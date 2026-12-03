#include "interpreter.h"
#include "runtime.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define ZPS_MAX_CALL_DEPTH 512
#define ZPS_MAX_TRACE_EVENTS 1500

typedef struct {
    const char *filename;
    int call_depth;
    int trace;
    int trace_count;
    int trace_truncated;
    int scope_depth;
} InterpContext;

typedef struct {
    int status;
    int has_return;
    Value return_val;
} ExecResult;

static const char *val_type_label(const Value *v) {
    if (!v) return "Null";
    switch (v->type) {
        case VAL_NULL: return "Null";
        case VAL_NUMBER: return "Number";
        case VAL_BOOL: return "Boolean";
        case VAL_STRING: return "String";
        case VAL_FUNCTION: return "Function";
    }
    return "Null";
}

static const char *binop_symbol(TokenType op) {
    switch (op) {
        case TOK_PLUS: return "+";
        case TOK_MINUS: return "-";
        case TOK_STAR: return "*";
        case TOK_SLASH: return "/";
        case TOK_PERCENT: return "%";
        case TOK_EQ: return "==";
        case TOK_NEQ: return "!=";
        case TOK_LT: return "<";
        case TOK_LTE: return "<=";
        case TOK_GT: return ">";
        case TOK_GTE: return ">=";
        case TOK_AND: return "and";
        case TOK_OR: return "or";
        default: return "?";
    }
}

static void trace_print_json_str(const char *s) {
    putchar('"');
    if (s) {
        for (const unsigned char *p = (const unsigned char *)s; *p; p++) {
            unsigned char ch = *p;
            if (ch == '"') {
                fputs("\\\"", stdout);
            } else if (ch == '\\') {
                fputs("\\\\", stdout);
            } else if (ch == '\n') {
                fputs("\\n", stdout);
            } else if (ch == '\r') {
                fputs("\\r", stdout);
            } else if (ch == '\t') {
                fputs("\\t", stdout);
            } else if (ch < 0x20) {
                printf("\\u%04x", ch);
            } else {
                putchar((int)ch);
            }
        }
    }
    putchar('"');
}

static int trace_can_emit(InterpContext *ctx) {
    if (!ctx || !ctx->trace) {
        return 0;
    }
    if (ctx->trace_count >= ZPS_MAX_TRACE_EVENTS) {
        if (!ctx->trace_truncated) {
            ctx->trace_truncated = 1;
            printf("{\"type\":\"trace_truncated\",\"limit\":%d}\n", ZPS_MAX_TRACE_EVENTS);
        }
        return 0;
    }
    ctx->trace_count++;
    return 1;
}

static int env_depth_calc(const Env *env) {
    int depth = -1;
    for (const Env *cur = env; cur != NULL; cur = cur->parent) {
        depth++;
    }
    return depth < 0 ? 0 : depth;
}

static void trace_print_env_array(const Env *env) {
    putchar('[');
    int first = 1;
    int depth = env_depth_calc(env);
    for (const Env *cur = env; cur != NULL; cur = cur->parent, depth--) {
        for (size_t i = 0; i < cur->count; i++) {
            const EnvEntry *entry = &cur->entries[i];
            if (entry->value.type == VAL_FUNCTION) {
                continue;
            }
            if (!first) {
                putchar(',');
            }
            first = 0;
            char *val_str = val_to_cstr(&entry->value);
            fputs("{\"name\":", stdout);
            trace_print_json_str(entry->name);
            fputs(",\"type\":", stdout);
            trace_print_json_str(val_type_label(&entry->value));
            fputs(",\"value\":", stdout);
            trace_print_json_str(val_str);
            printf(",\"scopeDepth\":%d,\"scopeLabel\":", depth);
            trace_print_json_str(depth == 0 ? "global" : "local");
            putchar('}');
            free(val_str);
        }
    }
    putchar(']');
}

static void trace_emit_var(InterpContext *ctx, const Env *env, const char *type, int line, const char *name, const Value *val) {
    if (!trace_can_emit(ctx)) return;
    char *val_str = val_to_cstr(val);
    fputs("{\"type\":", stdout);
    trace_print_json_str(type);
    printf(",\"line\":%d,\"name\":", line);
    trace_print_json_str(name);
    fputs(",\"value\":", stdout);
    trace_print_json_str(val_str);
    fputs(",\"valueType\":", stdout);
    trace_print_json_str(val_type_label(val));
    printf(",\"scopeDepth\":%d,\"variables\":", env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
    free(val_str);
}

static void trace_emit_expr_binary(InterpContext *ctx, const Env *env, int line, const char *op, const Value *left, const Value *right, const Value *result) {
    if (!trace_can_emit(ctx)) return;
    char *ls = val_to_cstr(left);
    char *rs = val_to_cstr(right);
    char *out = val_to_cstr(result);
    fputs("{\"type\":\"expression_eval\",\"line\":", stdout);
    printf("%d", line);
    fputs(",\"left\":", stdout);
    trace_print_json_str(ls);
    fputs(",\"op\":", stdout);
    trace_print_json_str(op);
    fputs(",\"right\":", stdout);
    trace_print_json_str(rs);
    fputs(",\"value\":", stdout);
    trace_print_json_str(out);
    fputs(",\"valueType\":", stdout);
    trace_print_json_str(val_type_label(result));
    printf(",\"scopeDepth\":%d,\"variables\":", env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
    free(ls);
    free(rs);
    free(out);
}

static void trace_emit_output(InterpContext *ctx, const Env *env, int line, const char *text) {
    if (!trace_can_emit(ctx)) return;
    printf("{\"type\":\"output\",\"line\":%d,\"value\":", line);
    trace_print_json_str(text);
    printf(",\"scopeDepth\":%d,\"variables\":", env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
}

static void trace_emit_branch(InterpContext *ctx, const Env *env, int line, const Value *cond, const char *taken) {
    if (!trace_can_emit(ctx)) return;
    char *cs = val_to_cstr(cond);
    printf("{\"type\":\"branch\",\"line\":%d,\"conditionValue\":", line);
    trace_print_json_str(cs);
    fputs(",\"taken\":", stdout);
    trace_print_json_str(taken);
    printf(",\"scopeDepth\":%d,\"variables\":", env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
    free(cs);
}

static void trace_emit_loop_iter(InterpContext *ctx, const Env *env, int line, long long index, long long total) {
    if (!trace_can_emit(ctx)) return;
    printf("{\"type\":\"loop_iteration\",\"line\":%d,\"index\":%lld,\"total\":%lld,\"scopeDepth\":%d,\"variables\":",
           line, index, total, env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
}

static void trace_emit_call(InterpContext *ctx, const Env *env, const char *type, int line, const char *callee, const Value *val_opt) {
    if (!trace_can_emit(ctx)) return;
    fputs("{\"type\":", stdout);
    trace_print_json_str(type);
    printf(",\"line\":%d,\"callee\":", line);
    trace_print_json_str(callee);
    if (val_opt) {
        char *vs = val_to_cstr(val_opt);
        fputs(",\"value\":", stdout);
        trace_print_json_str(vs);
        fputs(",\"valueType\":", stdout);
        trace_print_json_str(val_type_label(val_opt));
        free(vs);
    }
    printf(",\"scopeDepth\":%d,\"variables\":", env_depth_calc(env));
    trace_print_env_array(env);
    fputs("}\n", stdout);
}

static ExecResult exec_ok(void) {
    ExecResult r;
    r.status = ZPS_OK;
    r.has_return = 0;
    r.return_val = val_null();
    return r;
}

static ExecResult exec_err(void) {
    ExecResult r;
    r.status = ZPS_ERR_RUNTIME;
    r.has_return = 0;
    r.return_val = val_null();
    return r;
}

static int eval_expr(InterpContext *ctx, Env *env, const AstExpr *expr, Value *out_val);
static ExecResult exec_stmt(InterpContext *ctx, Env *env, const AstStmt *stmt);

static int values_equal(const Value *a, const Value *b) {
    if (a->type != b->type) {
        return 0;
    }
    switch (a->type) {
        case VAL_NULL:
            return 1;
        case VAL_BOOL:
            return a->boolean == b->boolean;
        case VAL_NUMBER:
            return a->number == b->number;
        case VAL_STRING:
            return strcmp(a->string ? a->string : "", b->string ? b->string : "") == 0;
        case VAL_FUNCTION:
            return a->func_decl == b->func_decl;
    }
    return 0;
}

static int call_function(InterpContext *ctx, Env *caller_env, const AstExpr *call_expr, Value *out_val) {
    Value callee_val = val_null();
    if (env_get(caller_env, call_expr->as.call.callee, &callee_val) != 0) {
        zps_report_error("RuntimeError", ctx->filename, call_expr->line, call_expr->column,
                         "Undefined function '%s'", call_expr->as.call.callee);
        return ZPS_ERR_RUNTIME;
    }

    if (callee_val.type != VAL_FUNCTION || !callee_val.func_decl) {
        val_free(&callee_val);
        zps_report_error("RuntimeError", ctx->filename, call_expr->line, call_expr->column,
                         "'%s' is not a function", call_expr->as.call.callee);
        return ZPS_ERR_RUNTIME;
    }

    const AstStmt *decl = callee_val.func_decl;
    size_t expected = decl->as.func_stmt.param_count;
    size_t got = call_expr->as.call.arg_count;
    if (got != expected) {
        val_free(&callee_val);
        zps_report_error("RuntimeError", ctx->filename, call_expr->line, call_expr->column,
                         "Function '%s' expected %zu argument(s) but got %zu",
                         call_expr->as.call.callee, expected, got);
        return ZPS_ERR_RUNTIME;
    }

    if (ctx->call_depth >= ZPS_MAX_CALL_DEPTH) {
        val_free(&callee_val);
        zps_report_error("RuntimeError", ctx->filename, call_expr->line, call_expr->column,
                         "Maximum call stack depth (%d) exceeded", ZPS_MAX_CALL_DEPTH);
        return ZPS_ERR_RUNTIME;
    }

    Value *arg_vals = NULL;
    if (got > 0) {
        arg_vals = (Value *)calloc(got, sizeof(Value));
        if (!arg_vals) {
            fprintf(stderr, "FatalError: Out of memory.\n");
            exit(1);
        }
        for (size_t i = 0; i < got; i++) {
            if (eval_expr(ctx, caller_env, call_expr->as.call.args[i], &arg_vals[i]) != ZPS_OK) {
                for (size_t j = 0; j < i; j++) val_free(&arg_vals[j]);
                free(arg_vals);
                val_free(&callee_val);
                return ZPS_ERR_RUNTIME;
            }
        }
    }

    Env *fn_env = env_new(callee_val.closure);
    for (size_t i = 0; i < expected; i++) {
        if (env_define(fn_env, decl->as.func_stmt.params[i], &arg_vals[i]) != 0) {
            for (size_t j = 0; j < got; j++) val_free(&arg_vals[j]);
            free(arg_vals);
            env_release(fn_env);
            val_free(&callee_val);
            zps_report_error("RuntimeError", ctx->filename, decl->line, decl->column,
                             "Duplicate parameter name '%s'", decl->as.func_stmt.params[i]);
            return ZPS_ERR_RUNTIME;
        }
    }

    for (size_t i = 0; i < got; i++) {
        val_free(&arg_vals[i]);
    }
    free(arg_vals);

    ctx->call_depth++;
    if (ctx->trace) {
        trace_emit_call(ctx, fn_env, "call_enter", call_expr->line, call_expr->as.call.callee, NULL);
    }
    const AstStmt *body = decl->as.func_stmt.body;
    ExecResult res = exec_ok();
    for (size_t i = 0; i < body->as.block_stmt.count; i++) {
        res = exec_stmt(ctx, fn_env, body->as.block_stmt.stmts[i]);
        if (res.status != ZPS_OK || res.has_return) {
            break;
        }
    }
    ctx->call_depth--;

    env_release(fn_env);
    val_free(&callee_val);

    if (res.status != ZPS_OK) {
        val_free(&res.return_val);
        return res.status;
    }

    *out_val = res.has_return ? res.return_val : val_null();
    if (ctx->trace) {
        trace_emit_call(ctx, caller_env, "call_return", call_expr->line, call_expr->as.call.callee, out_val);
    }
    return ZPS_OK;
}

static int eval_expr(InterpContext *ctx, Env *env, const AstExpr *expr, Value *out_val) {
    switch (expr->type) {
        case EXPR_NUMBER:
            *out_val = val_number(expr->as.number);
            return ZPS_OK;
        case EXPR_STRING:
            *out_val = val_string(expr->as.string);
            return ZPS_OK;
        case EXPR_BOOL:
            *out_val = val_bool(expr->as.boolean);
            return ZPS_OK;
        case EXPR_NULL:
            *out_val = val_null();
            return ZPS_OK;
        case EXPR_IDENT:
            if (env_get(env, expr->as.ident, out_val) != 0) {
                zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                 "Undefined variable '%s'", expr->as.ident);
                return ZPS_ERR_RUNTIME;
            }
            return ZPS_OK;
        case EXPR_UNARY: {
            Value right = val_null();
            if (eval_expr(ctx, env, expr->as.unary.right, &right) != ZPS_OK) {
                return ZPS_ERR_RUNTIME;
            }
            if (expr->as.unary.op == TOK_MINUS) {
                if (right.type != VAL_NUMBER) {
                    val_free(&right);
                    zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                     "Unary '-' operand must be a number");
                    return ZPS_ERR_RUNTIME;
                }
                *out_val = val_number(-right.number);
                val_free(&right);
                return ZPS_OK;
            }
            if (expr->as.unary.op == TOK_NOT) {
                *out_val = val_bool(!val_is_truthy(&right));
                val_free(&right);
                return ZPS_OK;
            }
            val_free(&right);
            return ZPS_ERR_RUNTIME;
        }
        case EXPR_BINARY: {
            /* Short-circuit logical operators */
            if (expr->as.binary.op == TOK_AND) {
                Value left = val_null();
                if (eval_expr(ctx, env, expr->as.binary.left, &left) != ZPS_OK) {
                    return ZPS_ERR_RUNTIME;
                }
                if (!val_is_truthy(&left)) {
                    val_free(&left);
                    *out_val = val_bool(0);
                    return ZPS_OK;
                }
                val_free(&left);
                Value right = val_null();
                if (eval_expr(ctx, env, expr->as.binary.right, &right) != ZPS_OK) {
                    return ZPS_ERR_RUNTIME;
                }
                *out_val = val_bool(val_is_truthy(&right));
                val_free(&right);
                return ZPS_OK;
            }
            if (expr->as.binary.op == TOK_OR) {
                Value left = val_null();
                if (eval_expr(ctx, env, expr->as.binary.left, &left) != ZPS_OK) {
                    return ZPS_ERR_RUNTIME;
                }
                if (val_is_truthy(&left)) {
                    val_free(&left);
                    *out_val = val_bool(1);
                    return ZPS_OK;
                }
                val_free(&left);
                Value right = val_null();
                if (eval_expr(ctx, env, expr->as.binary.right, &right) != ZPS_OK) {
                    return ZPS_ERR_RUNTIME;
                }
                *out_val = val_bool(val_is_truthy(&right));
                val_free(&right);
                return ZPS_OK;
            }

            Value left = val_null();
            if (eval_expr(ctx, env, expr->as.binary.left, &left) != ZPS_OK) {
                return ZPS_ERR_RUNTIME;
            }
            Value right = val_null();
            if (eval_expr(ctx, env, expr->as.binary.right, &right) != ZPS_OK) {
                val_free(&left);
                return ZPS_ERR_RUNTIME;
            }

            TokenType op = expr->as.binary.op;
            if (op == TOK_PLUS) {
                if (left.type == VAL_NUMBER && right.type == VAL_NUMBER) {
                    *out_val = val_number(left.number + right.number);
                    if (ctx->trace) {
                        trace_emit_expr_binary(ctx, env, expr->line, "+", &left, &right, out_val);
                    }
                    val_free(&left);
                    val_free(&right);
                    return ZPS_OK;
                }
                if (left.type == VAL_STRING || right.type == VAL_STRING) {
                    char *ls = val_to_cstr(&left);
                    char *rs = val_to_cstr(&right);
                    size_t l_len = strlen(ls);
                    size_t r_len = strlen(rs);
                    char *joined = (char *)malloc(l_len + r_len + 1);
                    if (!joined) {
                        fprintf(stderr, "FatalError: Out of memory.\n");
                        exit(1);
                    }
                    memcpy(joined, ls, l_len);
                    memcpy(joined + l_len, rs, r_len + 1);
                    *out_val = val_string(joined);
                    if (ctx->trace) {
                        trace_emit_expr_binary(ctx, env, expr->line, "+", &left, &right, out_val);
                    }
                    free(joined);
                    free(ls);
                    free(rs);
                    val_free(&left);
                    val_free(&right);
                    return ZPS_OK;
                }
                val_free(&left);
                val_free(&right);
                zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                 "Operands to '+' must be numbers or strings");
                return ZPS_ERR_RUNTIME;
            }

            if (op == TOK_EQ) {
                *out_val = val_bool(values_equal(&left, &right));
                if (ctx->trace) {
                    trace_emit_expr_binary(ctx, env, expr->line, "==", &left, &right, out_val);
                }
                val_free(&left);
                val_free(&right);
                return ZPS_OK;
            }
            if (op == TOK_NEQ) {
                *out_val = val_bool(!values_equal(&left, &right));
                if (ctx->trace) {
                    trace_emit_expr_binary(ctx, env, expr->line, "!=", &left, &right, out_val);
                }
                val_free(&left);
                val_free(&right);
                return ZPS_OK;
            }

            /* Remaining binary operators require two numbers */
            if (left.type != VAL_NUMBER || right.type != VAL_NUMBER) {
                val_free(&left);
                val_free(&right);
                zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                 "Operands to operator must be numbers");
                return ZPS_ERR_RUNTIME;
            }

            double a = left.number;
            double b = right.number;
            int status = ZPS_OK;

            switch (op) {
                case TOK_MINUS:
                    *out_val = val_number(a - b);
                    break;
                case TOK_STAR:
                    *out_val = val_number(a * b);
                    break;
                case TOK_SLASH:
                    if (b == 0.0) {
                        val_free(&left);
                        val_free(&right);
                        zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                         "Division by zero");
                        return ZPS_ERR_RUNTIME;
                    }
                    *out_val = val_number(a / b);
                    break;
                case TOK_PERCENT:
                    if (b == 0.0) {
                        val_free(&left);
                        val_free(&right);
                        zps_report_error("RuntimeError", ctx->filename, expr->line, expr->column,
                                         "Modulo by zero");
                        return ZPS_ERR_RUNTIME;
                    }
                    *out_val = val_number(fmod(a, b));
                    break;
                case TOK_LT:
                    *out_val = val_bool(a < b);
                    break;
                case TOK_LTE:
                    *out_val = val_bool(a <= b);
                    break;
                case TOK_GT:
                    *out_val = val_bool(a > b);
                    break;
                case TOK_GTE:
                    *out_val = val_bool(a >= b);
                    break;
                default:
                    status = ZPS_ERR_RUNTIME;
                    break;
            }
            if (status == ZPS_OK && ctx->trace) {
                trace_emit_expr_binary(ctx, env, expr->line, binop_symbol(op), &left, &right, out_val);
            }
            val_free(&left);
            val_free(&right);
            return status;
        }
        case EXPR_CALL:
            return call_function(ctx, env, expr, out_val);
    }
    return ZPS_ERR_RUNTIME;
}

static ExecResult exec_block(InterpContext *ctx, Env *parent_env, const AstStmt *block) {
    Env *scope = env_new(parent_env);
    ExecResult res = exec_ok();
    for (size_t i = 0; i < block->as.block_stmt.count; i++) {
        res = exec_stmt(ctx, scope, block->as.block_stmt.stmts[i]);
        if (res.status != ZPS_OK || res.has_return) {
            break;
        }
    }
    env_release(scope);
    return res;
}

static ExecResult exec_stmt(InterpContext *ctx, Env *env, const AstStmt *stmt) {
    switch (stmt->type) {
        case STMT_LET: {
            Value val = val_null();
            if (eval_expr(ctx, env, stmt->as.let_stmt.initializer, &val) != ZPS_OK) {
                return exec_err();
            }
            if (env_define(env, stmt->as.let_stmt.name, &val) != 0) {
                val_free(&val);
                zps_report_error("RuntimeError", ctx->filename, stmt->line, stmt->column,
                                 "Variable '%s' is already declared in this scope",
                                 stmt->as.let_stmt.name);
                return exec_err();
            }
            if (ctx->trace) {
                trace_emit_var(ctx, env, "variable_declaration", stmt->line, stmt->as.let_stmt.name, &val);
            }
            val_free(&val);
            return exec_ok();
        }
        case STMT_ASSIGN: {
            Value val = val_null();
            if (eval_expr(ctx, env, stmt->as.assign_stmt.value, &val) != ZPS_OK) {
                return exec_err();
            }
            if (env_assign(env, stmt->as.assign_stmt.name, &val) != 0) {
                val_free(&val);
                zps_report_error("RuntimeError", ctx->filename, stmt->line, stmt->column,
                                 "Undefined variable '%s'", stmt->as.assign_stmt.name);
                return exec_err();
            }
            if (ctx->trace) {
                trace_emit_var(ctx, env, "variable_update", stmt->line, stmt->as.assign_stmt.name, &val);
            }
            val_free(&val);
            return exec_ok();
        }
        case STMT_SAY: {
            if (ctx->trace) {
                size_t cap = 128;
                size_t len = 0;
                char *buf = (char *)malloc(cap);
                if (!buf) {
                    fprintf(stderr, "FatalError: Out of memory.\n");
                    exit(1);
                }
                buf[0] = '\0';
                for (size_t i = 0; i < stmt->as.say_stmt.arg_count; i++) {
                    Value val = val_null();
                    if (eval_expr(ctx, env, stmt->as.say_stmt.args[i], &val) != ZPS_OK) {
                        free(buf);
                        return exec_err();
                    }
                    char *s = val_to_cstr(&val);
                    size_t slen = strlen(s);
                    size_t needed = len + (i > 0 ? 1 : 0) + slen + 1;
                    if (needed > cap) {
                        while (cap < needed) cap *= 2;
                        char *next = (char *)realloc(buf, cap);
                        if (!next) {
                            fprintf(stderr, "FatalError: Out of memory.\n");
                            exit(1);
                        }
                        buf = next;
                    }
                    if (i > 0) {
                        buf[len++] = ' ';
                    }
                    memcpy(buf + len, s, slen + 1);
                    len += slen;
                    free(s);
                    val_free(&val);
                }
                trace_emit_output(ctx, env, stmt->line, buf);
                free(buf);
                return exec_ok();
            }

            for (size_t i = 0; i < stmt->as.say_stmt.arg_count; i++) {
                Value val = val_null();
                if (eval_expr(ctx, env, stmt->as.say_stmt.args[i], &val) != ZPS_OK) {
                    return exec_err();
                }
                if (i > 0) {
                    putchar(' ');
                }
                val_print(&val);
                val_free(&val);
            }
            putchar('\n');
            return exec_ok();
        }
        case STMT_EXPR: {
            Value val = val_null();
            if (eval_expr(ctx, env, stmt->as.expr_stmt.expr, &val) != ZPS_OK) {
                return exec_err();
            }
            val_free(&val);
            return exec_ok();
        }
        case STMT_BLOCK:
            return exec_block(ctx, env, stmt);
        case STMT_IF: {
            Value cond = val_null();
            if (eval_expr(ctx, env, stmt->as.if_stmt.condition, &cond) != ZPS_OK) {
                return exec_err();
            }
            int truthy = val_is_truthy(&cond);
            if (ctx->trace) {
                trace_emit_branch(ctx, env, stmt->line, &cond,
                                  truthy ? "then" : (stmt->as.if_stmt.else_branch ? "else" : "none"));
            }
            val_free(&cond);
            if (truthy) {
                return exec_stmt(ctx, env, stmt->as.if_stmt.then_branch);
            } else if (stmt->as.if_stmt.else_branch) {
                return exec_stmt(ctx, env, stmt->as.if_stmt.else_branch);
            }
            return exec_ok();
        }
        case STMT_REPEAT: {
            Value count_val = val_null();
            if (eval_expr(ctx, env, stmt->as.repeat_stmt.count, &count_val) != ZPS_OK) {
                return exec_err();
            }
            if (count_val.type != VAL_NUMBER || isnan(count_val.number) || isinf(count_val.number) ||
                count_val.number < 0.0 || floor(count_val.number) != count_val.number) {
                val_free(&count_val);
                zps_report_error("RuntimeError", ctx->filename, stmt->line, stmt->column,
                                 "'repeat' count must be a non-negative integer");
                return exec_err();
            }
            long long iterations = (long long)count_val.number;
            val_free(&count_val);

            for (long long i = 0; i < iterations; i++) {
                if (ctx->trace) {
                    trace_emit_loop_iter(ctx, env, stmt->line, i + 1, iterations);
                }
                ExecResult res = exec_block(ctx, env, stmt->as.repeat_stmt.body);
                if (res.status != ZPS_OK || res.has_return) {
                    return res;
                }
            }
            return exec_ok();
        }
        case STMT_FUNCTION: {
            Value fn = val_function((AstStmt *)stmt, env);
            if (env_define(env, stmt->as.func_stmt.name, &fn) != 0) {
                val_free(&fn);
                zps_report_error("RuntimeError", ctx->filename, stmt->line, stmt->column,
                                 "Identifier '%s' is already declared in this scope",
                                 stmt->as.func_stmt.name);
                return exec_err();
            }
            val_free(&fn);
            return exec_ok();
        }
        case STMT_RETURN: {
            ExecResult res = exec_ok();
            res.has_return = 1;
            if (stmt->as.return_stmt.value) {
                if (eval_expr(ctx, env, stmt->as.return_stmt.value, &res.return_val) != ZPS_OK) {
                    return exec_err();
                }
            }
            return res;
        }
    }
    return exec_ok();
}

static int run_program_internal(const AstProgram *program, const char *filename, int trace) {
    InterpContext ctx;
    ctx.filename = filename ? filename : "<input>";
    ctx.call_depth = 0;
    ctx.trace = trace;
    ctx.trace_count = 0;
    ctx.trace_truncated = 0;
    ctx.scope_depth = 0;

    Env *global = env_new(NULL);
    int status = ZPS_OK;

    for (size_t i = 0; i < program->count; i++) {
        ExecResult res = exec_stmt(&ctx, global, program->stmts[i]);
        if (res.status != ZPS_OK) {
            val_free(&res.return_val);
            status = res.status;
            break;
        }
        if (res.has_return) {
            val_free(&res.return_val);
            zps_report_error("RuntimeError", ctx.filename,
                             program->stmts[i]->line, program->stmts[i]->column,
                             "Cannot 'return' from top-level code");
            status = ZPS_ERR_RUNTIME;
            break;
        }
    }

    /* Break any function-closure reference cycle on global before releasing */
    for (size_t i = 0; i < global->count; i++) {
        free(global->entries[i].name);
        global->entries[i].name = NULL;
        val_free(&global->entries[i].value);
    }
    global->count = 0;
    env_release(global);
    return status;
}

int interpreter_execute(const AstProgram *program, const char *filename) {
    return run_program_internal(program, filename, 0);
}

int interpreter_execute_traced(const AstProgram *program, const char *filename) {
    return run_program_internal(program, filename, 1);
}
