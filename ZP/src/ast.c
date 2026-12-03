#include "ast.h"
#include "runtime.h"
#include <stdio.h>
#include <stdlib.h>

static void *ast_alloc(size_t size) {
    void *ptr = calloc(1, size);
    if (!ptr) {
        fprintf(stderr, "FatalError: Out of memory.\n");
        exit(1);
    }
    return ptr;
}

AstExpr *ast_expr_number(double value, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_NUMBER;
    e->line = line;
    e->column = col;
    e->as.number = value;
    return e;
}

AstExpr *ast_expr_string(const char *value, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_STRING;
    e->line = line;
    e->column = col;
    e->as.string = zps_strdup(value ? value : "");
    return e;
}

AstExpr *ast_expr_bool(int value, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_BOOL;
    e->line = line;
    e->column = col;
    e->as.boolean = value ? 1 : 0;
    return e;
}

AstExpr *ast_expr_null(int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_NULL;
    e->line = line;
    e->column = col;
    return e;
}

AstExpr *ast_expr_ident(const char *name, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_IDENT;
    e->line = line;
    e->column = col;
    e->as.ident = zps_strdup(name);
    return e;
}

AstExpr *ast_expr_unary(TokenType op, AstExpr *right, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_UNARY;
    e->line = line;
    e->column = col;
    e->as.unary.op = op;
    e->as.unary.right = right;
    return e;
}

AstExpr *ast_expr_binary(TokenType op, AstExpr *left, AstExpr *right, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_BINARY;
    e->line = line;
    e->column = col;
    e->as.binary.op = op;
    e->as.binary.left = left;
    e->as.binary.right = right;
    return e;
}

AstExpr *ast_expr_call(const char *callee, AstExpr **args, size_t arg_count, int line, int col) {
    AstExpr *e = (AstExpr *)ast_alloc(sizeof(AstExpr));
    e->type = EXPR_CALL;
    e->line = line;
    e->column = col;
    e->as.call.callee = zps_strdup(callee);
    e->as.call.args = args;
    e->as.call.arg_count = arg_count;
    return e;
}

AstStmt *ast_stmt_let(const char *name, AstExpr *initializer, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_LET;
    s->line = line;
    s->column = col;
    s->as.let_stmt.name = zps_strdup(name);
    s->as.let_stmt.initializer = initializer;
    return s;
}

AstStmt *ast_stmt_assign(const char *name, AstExpr *value, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_ASSIGN;
    s->line = line;
    s->column = col;
    s->as.assign_stmt.name = zps_strdup(name);
    s->as.assign_stmt.value = value;
    return s;
}

AstStmt *ast_stmt_say(AstExpr **args, size_t arg_count, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_SAY;
    s->line = line;
    s->column = col;
    s->as.say_stmt.args = args;
    s->as.say_stmt.arg_count = arg_count;
    return s;
}

AstStmt *ast_stmt_expr(AstExpr *expr, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_EXPR;
    s->line = line;
    s->column = col;
    s->as.expr_stmt.expr = expr;
    return s;
}

AstStmt *ast_stmt_block(AstStmt **stmts, size_t count, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_BLOCK;
    s->line = line;
    s->column = col;
    s->as.block_stmt.stmts = stmts;
    s->as.block_stmt.count = count;
    return s;
}

AstStmt *ast_stmt_if(AstExpr *condition, AstStmt *then_branch, AstStmt *else_branch, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_IF;
    s->line = line;
    s->column = col;
    s->as.if_stmt.condition = condition;
    s->as.if_stmt.then_branch = then_branch;
    s->as.if_stmt.else_branch = else_branch;
    return s;
}

AstStmt *ast_stmt_repeat(AstExpr *count, AstStmt *body, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_REPEAT;
    s->line = line;
    s->column = col;
    s->as.repeat_stmt.count = count;
    s->as.repeat_stmt.body = body;
    return s;
}

AstStmt *ast_stmt_function(const char *name, char **params, size_t param_count, AstStmt *body, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_FUNCTION;
    s->line = line;
    s->column = col;
    s->as.func_stmt.name = zps_strdup(name);
    s->as.func_stmt.params = params;
    s->as.func_stmt.param_count = param_count;
    s->as.func_stmt.body = body;
    return s;
}

AstStmt *ast_stmt_return(AstExpr *value, int line, int col) {
    AstStmt *s = (AstStmt *)ast_alloc(sizeof(AstStmt));
    s->type = STMT_RETURN;
    s->line = line;
    s->column = col;
    s->as.return_stmt.value = value;
    return s;
}

void ast_program_init(AstProgram *program) {
    program->stmts = NULL;
    program->count = 0;
    program->capacity = 0;
}

void ast_program_add(AstProgram *program, AstStmt *stmt) {
    if (program->count == program->capacity) {
        size_t next_cap = program->capacity ? program->capacity * 2 : 16;
        AstStmt **next = (AstStmt **)realloc(program->stmts, next_cap * sizeof(AstStmt *));
        if (!next) {
            fprintf(stderr, "FatalError: Out of memory.\n");
            exit(1);
        }
        program->stmts = next;
        program->capacity = next_cap;
    }
    program->stmts[program->count++] = stmt;
}

void ast_expr_free(AstExpr *expr) {
    if (!expr) {
        return;
    }
    switch (expr->type) {
        case EXPR_NUMBER:
        case EXPR_BOOL:
        case EXPR_NULL:
            break;
        case EXPR_STRING:
            free(expr->as.string);
            break;
        case EXPR_IDENT:
            free(expr->as.ident);
            break;
        case EXPR_UNARY:
            ast_expr_free(expr->as.unary.right);
            break;
        case EXPR_BINARY:
            ast_expr_free(expr->as.binary.left);
            ast_expr_free(expr->as.binary.right);
            break;
        case EXPR_CALL:
            free(expr->as.call.callee);
            for (size_t i = 0; i < expr->as.call.arg_count; i++) {
                ast_expr_free(expr->as.call.args[i]);
            }
            free(expr->as.call.args);
            break;
    }
    free(expr);
}

void ast_stmt_free(AstStmt *stmt) {
    if (!stmt) {
        return;
    }
    switch (stmt->type) {
        case STMT_LET:
            free(stmt->as.let_stmt.name);
            ast_expr_free(stmt->as.let_stmt.initializer);
            break;
        case STMT_ASSIGN:
            free(stmt->as.assign_stmt.name);
            ast_expr_free(stmt->as.assign_stmt.value);
            break;
        case STMT_SAY:
            for (size_t i = 0; i < stmt->as.say_stmt.arg_count; i++) {
                ast_expr_free(stmt->as.say_stmt.args[i]);
            }
            free(stmt->as.say_stmt.args);
            break;
        case STMT_EXPR:
            ast_expr_free(stmt->as.expr_stmt.expr);
            break;
        case STMT_BLOCK:
            for (size_t i = 0; i < stmt->as.block_stmt.count; i++) {
                ast_stmt_free(stmt->as.block_stmt.stmts[i]);
            }
            free(stmt->as.block_stmt.stmts);
            break;
        case STMT_IF:
            ast_expr_free(stmt->as.if_stmt.condition);
            ast_stmt_free(stmt->as.if_stmt.then_branch);
            ast_stmt_free(stmt->as.if_stmt.else_branch);
            break;
        case STMT_REPEAT:
            ast_expr_free(stmt->as.repeat_stmt.count);
            ast_stmt_free(stmt->as.repeat_stmt.body);
            break;
        case STMT_FUNCTION:
            free(stmt->as.func_stmt.name);
            for (size_t i = 0; i < stmt->as.func_stmt.param_count; i++) {
                free(stmt->as.func_stmt.params[i]);
            }
            free(stmt->as.func_stmt.params);
            ast_stmt_free(stmt->as.func_stmt.body);
            break;
        case STMT_RETURN:
            ast_expr_free(stmt->as.return_stmt.value);
            break;
    }
    free(stmt);
}

void ast_program_free(AstProgram *program) {
    if (!program) {
        return;
    }
    for (size_t i = 0; i < program->count; i++) {
        ast_stmt_free(program->stmts[i]);
    }
    free(program->stmts);
    program->stmts = NULL;
    program->count = 0;
    program->capacity = 0;
}

static void print_indent(int indent) {
    for (int i = 0; i < indent; i++) {
        printf("  ");
    }
}

static const char *op_symbol(TokenType op) {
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
        case TOK_NOT: return "not";
        default: return "?";
    }
}

static void print_expr(const AstExpr *e, int indent) {
    if (!e) return;
    print_indent(indent);
    switch (e->type) {
        case EXPR_NUMBER:
            printf("Number(%.15g)\n", e->as.number);
            break;
        case EXPR_STRING:
            printf("String(\"%s\")\n", e->as.string);
            break;
        case EXPR_BOOL:
            printf("Bool(%s)\n", e->as.boolean ? "true" : "false");
            break;
        case EXPR_NULL:
            printf("Null\n");
            break;
        case EXPR_IDENT:
            printf("Ident(%s)\n", e->as.ident);
            break;
        case EXPR_UNARY:
            printf("Unary(%s)\n", op_symbol(e->as.unary.op));
            print_expr(e->as.unary.right, indent + 1);
            break;
        case EXPR_BINARY:
            printf("Binary(%s)\n", op_symbol(e->as.binary.op));
            print_expr(e->as.binary.left, indent + 1);
            print_expr(e->as.binary.right, indent + 1);
            break;
        case EXPR_CALL:
            printf("Call(%s)\n", e->as.call.callee);
            for (size_t i = 0; i < e->as.call.arg_count; i++) {
                print_expr(e->as.call.args[i], indent + 1);
            }
            break;
    }
}

static void print_stmt(const AstStmt *s, int indent) {
    if (!s) return;
    print_indent(indent);
    switch (s->type) {
        case STMT_LET:
            printf("Let(%s)\n", s->as.let_stmt.name);
            print_expr(s->as.let_stmt.initializer, indent + 1);
            break;
        case STMT_ASSIGN:
            printf("Assign(%s)\n", s->as.assign_stmt.name);
            print_expr(s->as.assign_stmt.value, indent + 1);
            break;
        case STMT_SAY:
            printf("Say\n");
            for (size_t i = 0; i < s->as.say_stmt.arg_count; i++) {
                print_expr(s->as.say_stmt.args[i], indent + 1);
            }
            break;
        case STMT_EXPR:
            printf("ExprStmt\n");
            print_expr(s->as.expr_stmt.expr, indent + 1);
            break;
        case STMT_BLOCK:
            printf("Block\n");
            for (size_t i = 0; i < s->as.block_stmt.count; i++) {
                print_stmt(s->as.block_stmt.stmts[i], indent + 1);
            }
            break;
        case STMT_IF:
            printf("If\n");
            print_expr(s->as.if_stmt.condition, indent + 1);
            print_stmt(s->as.if_stmt.then_branch, indent + 1);
            if (s->as.if_stmt.else_branch) {
                print_indent(indent);
                printf("Else\n");
                print_stmt(s->as.if_stmt.else_branch, indent + 1);
            }
            break;
        case STMT_REPEAT:
            printf("Repeat\n");
            print_expr(s->as.repeat_stmt.count, indent + 1);
            print_stmt(s->as.repeat_stmt.body, indent + 1);
            break;
        case STMT_FUNCTION:
            printf("Function(%s", s->as.func_stmt.name);
            for (size_t i = 0; i < s->as.func_stmt.param_count; i++) {
                printf("%s%s", i == 0 ? ": " : ", ", s->as.func_stmt.params[i]);
            }
            printf(")\n");
            print_stmt(s->as.func_stmt.body, indent + 1);
            break;
        case STMT_RETURN:
            printf("Return\n");
            if (s->as.return_stmt.value) {
                print_expr(s->as.return_stmt.value, indent + 1);
            }
            break;
    }
}

void ast_program_print(const AstProgram *program) {
    printf("Program\n");
    for (size_t i = 0; i < program->count; i++) {
        print_stmt(program->stmts[i], 1);
    }
}
