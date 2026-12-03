#include "parser.h"
#include "runtime.h"
#include <stdio.h>
#include <stdlib.h>

typedef struct {
    const TokenList *tokens;
    size_t pos;
    const char *filename;
    int had_error;
} Parser;

static const Token *peek(const Parser *p) {
    if (p->pos >= p->tokens->count) {
        return &p->tokens->items[p->tokens->count - 1];
    }
    return &p->tokens->items[p->pos];
}

static const Token *peek_next(const Parser *p) {
    if (p->pos + 1 >= p->tokens->count) {
        return &p->tokens->items[p->tokens->count - 1];
    }
    return &p->tokens->items[p->pos + 1];
}

static const Token *advance(Parser *p) {
    const Token *t = peek(p);
    if (t->type != TOK_EOF) {
        p->pos++;
    }
    return t;
}

static int check(const Parser *p, TokenType type) {
    return peek(p)->type == type;
}

static int match(Parser *p, TokenType type) {
    if (check(p, type)) {
        advance(p);
        return 1;
    }
    return 0;
}

static void syntax_error(Parser *p, const Token *tok, const char *msg) {
    if (p->had_error) {
        return;
    }
    p->had_error = 1;
    zps_report_error("SyntaxError", p->filename, tok->line, tok->column, "%s", msg);
}

static const Token *expect(Parser *p, TokenType type, const char *msg) {
    if (check(p, type)) {
        return advance(p);
    }
    syntax_error(p, peek(p), msg);
    return NULL;
}

static AstExpr *parse_expression(Parser *p);
static AstStmt *parse_statement(Parser *p);

static AstExpr *parse_primary(Parser *p) {
    const Token *t = peek(p);
    if (t->type == TOK_NUMBER) {
        advance(p);
        return ast_expr_number(t->number_value, t->line, t->column);
    }
    if (t->type == TOK_STRING) {
        advance(p);
        return ast_expr_string(t->lexeme, t->line, t->column);
    }
    if (t->type == TOK_TRUE) {
        advance(p);
        return ast_expr_bool(1, t->line, t->column);
    }
    if (t->type == TOK_FALSE) {
        advance(p);
        return ast_expr_bool(0, t->line, t->column);
    }
    if (t->type == TOK_NULL) {
        advance(p);
        return ast_expr_null(t->line, t->column);
    }
    if (t->type == TOK_IDENTIFIER) {
        advance(p);
        if (match(p, TOK_LPAREN)) {
            AstExpr **args = NULL;
            size_t arg_count = 0;
            size_t arg_cap = 0;

            if (!check(p, TOK_RPAREN)) {
                do {
                    AstExpr *arg = parse_expression(p);
                    if (!arg) {
                        for (size_t i = 0; i < arg_count; i++) ast_expr_free(args[i]);
                        free(args);
                        return NULL;
                    }
                    if (arg_count == arg_cap) {
                        arg_cap = arg_cap ? arg_cap * 2 : 4;
                        AstExpr **next = (AstExpr **)realloc(args, arg_cap * sizeof(AstExpr *));
                        if (!next) {
                            fprintf(stderr, "FatalError: Out of memory.\n");
                            exit(1);
                        }
                        args = next;
                    }
                    args[arg_count++] = arg;
                } while (match(p, TOK_COMMA));
            }

            if (!expect(p, TOK_RPAREN, "Expected ')' after function arguments")) {
                for (size_t i = 0; i < arg_count; i++) ast_expr_free(args[i]);
                free(args);
                return NULL;
            }
            return ast_expr_call(t->lexeme, args, arg_count, t->line, t->column);
        }
        return ast_expr_ident(t->lexeme, t->line, t->column);
    }
    if (t->type == TOK_LPAREN) {
        advance(p);
        AstExpr *inner = parse_expression(p);
        if (!inner) {
            return NULL;
        }
        if (!expect(p, TOK_RPAREN, "Expected ')'")) {
            ast_expr_free(inner);
            return NULL;
        }
        return inner;
    }

    if (t->type == TOK_EOF) {
        syntax_error(p, t, "Unexpected end of file while expecting an expression");
    } else {
        char buf[160];
        snprintf(buf, sizeof(buf), "Expected expression before '%s'", t->lexeme ? t->lexeme : "");
        syntax_error(p, t, buf);
    }
    return NULL;
}

static AstExpr *parse_unary(Parser *p) {
    if (check(p, TOK_MINUS) || check(p, TOK_NOT)) {
        const Token *op = advance(p);
        AstExpr *right = parse_unary(p);
        if (!right) {
            return NULL;
        }
        return ast_expr_unary(op->type, right, op->line, op->column);
    }
    return parse_primary(p);
}

static AstExpr *parse_factor(Parser *p) {
    AstExpr *left = parse_unary(p);
    if (!left) return NULL;

    while (check(p, TOK_STAR) || check(p, TOK_SLASH) || check(p, TOK_PERCENT)) {
        const Token *op = advance(p);
        AstExpr *right = parse_unary(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_term(Parser *p) {
    AstExpr *left = parse_factor(p);
    if (!left) return NULL;

    while (check(p, TOK_PLUS) || check(p, TOK_MINUS)) {
        const Token *op = advance(p);
        AstExpr *right = parse_factor(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_comparison(Parser *p) {
    AstExpr *left = parse_term(p);
    if (!left) return NULL;

    while (check(p, TOK_LT) || check(p, TOK_LTE) || check(p, TOK_GT) || check(p, TOK_GTE)) {
        const Token *op = advance(p);
        AstExpr *right = parse_term(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_equality(Parser *p) {
    AstExpr *left = parse_comparison(p);
    if (!left) return NULL;

    while (check(p, TOK_EQ) || check(p, TOK_NEQ)) {
        const Token *op = advance(p);
        AstExpr *right = parse_comparison(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_and(Parser *p) {
    AstExpr *left = parse_equality(p);
    if (!left) return NULL;

    while (check(p, TOK_AND)) {
        const Token *op = advance(p);
        AstExpr *right = parse_equality(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_or(Parser *p) {
    AstExpr *left = parse_and(p);
    if (!left) return NULL;

    while (check(p, TOK_OR)) {
        const Token *op = advance(p);
        AstExpr *right = parse_and(p);
        if (!right) {
            ast_expr_free(left);
            return NULL;
        }
        left = ast_expr_binary(op->type, left, right, op->line, op->column);
    }
    return left;
}

static AstExpr *parse_expression(Parser *p) {
    return parse_or(p);
}

static AstStmt *parse_block(Parser *p) {
    const Token *open = expect(p, TOK_LBRACE, "Expected '{' to start block");
    if (!open) return NULL;

    AstStmt **stmts = NULL;
    size_t count = 0;
    size_t cap = 0;

    while (!check(p, TOK_RBRACE) && !check(p, TOK_EOF)) {
        AstStmt *st = parse_statement(p);
        if (!st) {
            for (size_t i = 0; i < count; i++) ast_stmt_free(stmts[i]);
            free(stmts);
            return NULL;
        }
        if (count == cap) {
            cap = cap ? cap * 2 : 8;
            AstStmt **next = (AstStmt **)realloc(stmts, cap * sizeof(AstStmt *));
            if (!next) {
                fprintf(stderr, "FatalError: Out of memory.\n");
                exit(1);
            }
            stmts = next;
        }
        stmts[count++] = st;
    }

    if (!expect(p, TOK_RBRACE, "Expected '}' after block")) {
        for (size_t i = 0; i < count; i++) ast_stmt_free(stmts[i]);
        free(stmts);
        return NULL;
    }
    return ast_stmt_block(stmts, count, open->line, open->column);
}

static AstStmt *parse_let(Parser *p) {
    const Token *kw = advance(p); /* consume 'let' */
    const Token *name = expect(p, TOK_IDENTIFIER, "Expected variable name after 'let'");
    if (!name) return NULL;

    if (!expect(p, TOK_ASSIGN, "Expected '=' after variable name")) {
        return NULL;
    }

    AstExpr *init = parse_expression(p);
    if (!init) return NULL;

    if (!expect(p, TOK_SEMICOLON, "Expected ';' after variable declaration")) {
        ast_expr_free(init);
        return NULL;
    }

    return ast_stmt_let(name->lexeme, init, kw->line, kw->column);
}

static AstStmt *parse_say(Parser *p) {
    const Token *kw = advance(p); /* consume 'say' */
    if (!expect(p, TOK_LPAREN, "Expected '(' after 'say'")) {
        return NULL;
    }

    if (check(p, TOK_RPAREN)) {
        syntax_error(p, peek(p), "Expected at least one expression inside 'say(...)'");
        return NULL;
    }

    AstExpr **args = NULL;
    size_t arg_count = 0;
    size_t arg_cap = 0;

    do {
        AstExpr *expr = parse_expression(p);
        if (!expr) {
            for (size_t i = 0; i < arg_count; i++) ast_expr_free(args[i]);
            free(args);
            return NULL;
        }
        if (arg_count == arg_cap) {
            arg_cap = arg_cap ? arg_cap * 2 : 4;
            AstExpr **next = (AstExpr **)realloc(args, arg_cap * sizeof(AstExpr *));
            if (!next) {
                fprintf(stderr, "FatalError: Out of memory.\n");
                exit(1);
            }
            args = next;
        }
        args[arg_count++] = expr;
    } while (match(p, TOK_COMMA));

    if (!expect(p, TOK_RPAREN, "Expected ')'")) {
        for (size_t i = 0; i < arg_count; i++) ast_expr_free(args[i]);
        free(args);
        return NULL;
    }

    if (!expect(p, TOK_SEMICOLON, "Expected ';' after say(...)")) {
        for (size_t i = 0; i < arg_count; i++) ast_expr_free(args[i]);
        free(args);
        return NULL;
    }

    return ast_stmt_say(args, arg_count, kw->line, kw->column);
}

static AstStmt *parse_if(Parser *p) {
    const Token *kw = advance(p); /* consume 'if' */
    AstExpr *cond = parse_expression(p);
    if (!cond) return NULL;

    AstStmt *then_branch = parse_block(p);
    if (!then_branch) {
        ast_expr_free(cond);
        return NULL;
    }

    AstStmt *else_branch = NULL;
    if (match(p, TOK_ELSE)) {
        if (check(p, TOK_IF)) {
            else_branch = parse_if(p);
        } else {
            else_branch = parse_block(p);
        }
        if (!else_branch) {
            ast_expr_free(cond);
            ast_stmt_free(then_branch);
            return NULL;
        }
    }

    return ast_stmt_if(cond, then_branch, else_branch, kw->line, kw->column);
}

static AstStmt *parse_repeat(Parser *p) {
    const Token *kw = advance(p); /* consume 'repeat' */
    AstExpr *count = parse_expression(p);
    if (!count) return NULL;

    AstStmt *body = parse_block(p);
    if (!body) {
        ast_expr_free(count);
        return NULL;
    }

    return ast_stmt_repeat(count, body, kw->line, kw->column);
}

static AstStmt *parse_function(Parser *p) {
    const Token *kw = advance(p); /* consume 'function' */
    const Token *name = expect(p, TOK_IDENTIFIER, "Expected function name after 'function'");
    if (!name) return NULL;

    if (!expect(p, TOK_LPAREN, "Expected '(' after function name")) {
        return NULL;
    }

    char **params = NULL;
    size_t param_count = 0;
    size_t param_cap = 0;

    if (!check(p, TOK_RPAREN)) {
        do {
            const Token *param = expect(p, TOK_IDENTIFIER, "Expected parameter name");
            if (!param) {
                for (size_t i = 0; i < param_count; i++) free(params[i]);
                free(params);
                return NULL;
            }
            if (param_count == param_cap) {
                param_cap = param_cap ? param_cap * 2 : 4;
                char **next = (char **)realloc(params, param_cap * sizeof(char *));
                if (!next) {
                    fprintf(stderr, "FatalError: Out of memory.\n");
                    exit(1);
                }
                params = next;
            }
            params[param_count++] = zps_strdup(param->lexeme);
        } while (match(p, TOK_COMMA));
    }

    if (!expect(p, TOK_RPAREN, "Expected ')' after parameter list")) {
        for (size_t i = 0; i < param_count; i++) free(params[i]);
        free(params);
        return NULL;
    }

    AstStmt *body = parse_block(p);
    if (!body) {
        for (size_t i = 0; i < param_count; i++) free(params[i]);
        free(params);
        return NULL;
    }

    return ast_stmt_function(name->lexeme, params, param_count, body, kw->line, kw->column);
}

static AstStmt *parse_return(Parser *p) {
    const Token *kw = advance(p); /* consume 'return' */
    AstExpr *value = NULL;
    if (!check(p, TOK_SEMICOLON)) {
        value = parse_expression(p);
        if (!value) return NULL;
    }
    if (!expect(p, TOK_SEMICOLON, "Expected ';' after return statement")) {
        ast_expr_free(value);
        return NULL;
    }
    return ast_stmt_return(value, kw->line, kw->column);
}

static AstStmt *parse_statement(Parser *p) {
    if (check(p, TOK_LET)) return parse_let(p);
    if (check(p, TOK_SAY)) return parse_say(p);
    if (check(p, TOK_IF)) return parse_if(p);
    if (check(p, TOK_REPEAT)) return parse_repeat(p);
    if (check(p, TOK_FUNCTION)) return parse_function(p);
    if (check(p, TOK_RETURN)) return parse_return(p);
    if (check(p, TOK_LBRACE)) return parse_block(p);

    if (check(p, TOK_IDENTIFIER) && peek_next(p)->type == TOK_ASSIGN) {
        const Token *name = advance(p);
        advance(p); /* consume '=' */
        AstExpr *val = parse_expression(p);
        if (!val) return NULL;
        if (!expect(p, TOK_SEMICOLON, "Expected ';' after assignment")) {
            ast_expr_free(val);
            return NULL;
        }
        return ast_stmt_assign(name->lexeme, val, name->line, name->column);
    }

    const Token *start = peek(p);
    AstExpr *expr = parse_expression(p);
    if (!expr) return NULL;
    if (!expect(p, TOK_SEMICOLON, "Expected ';' after expression")) {
        ast_expr_free(expr);
        return NULL;
    }
    return ast_stmt_expr(expr, start->line, start->column);
}

int parser_parse(const TokenList *tokens, const char *filename, AstProgram *out_program) {
    ast_program_init(out_program);

    Parser p;
    p.tokens = tokens;
    p.pos = 0;
    p.filename = filename ? filename : "<input>";
    p.had_error = 0;

    while (!check(&p, TOK_EOF)) {
        AstStmt *stmt = parse_statement(&p);
        if (!stmt || p.had_error) {
            ast_stmt_free(stmt);
            ast_program_free(out_program);
            return ZPS_ERR_SYNTAX;
        }
        ast_program_add(out_program, stmt);
    }

    return ZPS_OK;
}
