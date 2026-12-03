#ifndef ZPS_AST_H
#define ZPS_AST_H

#include "lexer.h"
#include <stddef.h>

typedef enum {
    EXPR_NUMBER,
    EXPR_STRING,
    EXPR_BOOL,
    EXPR_NULL,
    EXPR_IDENT,
    EXPR_UNARY,
    EXPR_BINARY,
    EXPR_CALL
} ExprType;

typedef struct AstExpr AstExpr;
typedef struct AstStmt AstStmt;

struct AstExpr {
    ExprType type;
    int line;
    int column;
    union {
        double number;
        char *string;
        int boolean;
        char *ident;
        struct {
            TokenType op;
            AstExpr *right;
        } unary;
        struct {
            TokenType op;
            AstExpr *left;
            AstExpr *right;
        } binary;
        struct {
            char *callee;
            AstExpr **args;
            size_t arg_count;
        } call;
    } as;
};

typedef enum {
    STMT_LET,
    STMT_ASSIGN,
    STMT_SAY,
    STMT_EXPR,
    STMT_BLOCK,
    STMT_IF,
    STMT_REPEAT,
    STMT_FUNCTION,
    STMT_RETURN
} StmtType;

struct AstStmt {
    StmtType type;
    int line;
    int column;
    union {
        struct {
            char *name;
            AstExpr *initializer;
        } let_stmt;
        struct {
            char *name;
            AstExpr *value;
        } assign_stmt;
        struct {
            AstExpr **args;
            size_t arg_count;
        } say_stmt;
        struct {
            AstExpr *expr;
        } expr_stmt;
        struct {
            AstStmt **stmts;
            size_t count;
        } block_stmt;
        struct {
            AstExpr *condition;
            AstStmt *then_branch;
            AstStmt *else_branch;
        } if_stmt;
        struct {
            AstExpr *count;
            AstStmt *body;
        } repeat_stmt;
        struct {
            char *name;
            char **params;
            size_t param_count;
            AstStmt *body;
        } func_stmt;
        struct {
            AstExpr *value;
        } return_stmt;
    } as;
};

typedef struct {
    AstStmt **stmts;
    size_t count;
    size_t capacity;
} AstProgram;

/* Expression constructors */
AstExpr *ast_expr_number(double value, int line, int col);
AstExpr *ast_expr_string(const char *value, int line, int col);
AstExpr *ast_expr_bool(int value, int line, int col);
AstExpr *ast_expr_null(int line, int col);
AstExpr *ast_expr_ident(const char *name, int line, int col);
AstExpr *ast_expr_unary(TokenType op, AstExpr *right, int line, int col);
AstExpr *ast_expr_binary(TokenType op, AstExpr *left, AstExpr *right, int line, int col);
AstExpr *ast_expr_call(const char *callee, AstExpr **args, size_t arg_count, int line, int col);

/* Statement constructors */
AstStmt *ast_stmt_let(const char *name, AstExpr *initializer, int line, int col);
AstStmt *ast_stmt_assign(const char *name, AstExpr *value, int line, int col);
AstStmt *ast_stmt_say(AstExpr **args, size_t arg_count, int line, int col);
AstStmt *ast_stmt_expr(AstExpr *expr, int line, int col);
AstStmt *ast_stmt_block(AstStmt **stmts, size_t count, int line, int col);
AstStmt *ast_stmt_if(AstExpr *condition, AstStmt *then_branch, AstStmt *else_branch, int line, int col);
AstStmt *ast_stmt_repeat(AstExpr *count, AstStmt *body, int line, int col);
AstStmt *ast_stmt_function(const char *name, char **params, size_t param_count, AstStmt *body, int line, int col);
AstStmt *ast_stmt_return(AstExpr *value, int line, int col);

/* Program lifecycle & debugging */
void ast_program_init(AstProgram *program);
void ast_program_add(AstProgram *program, AstStmt *stmt);
void ast_expr_free(AstExpr *expr);
void ast_stmt_free(AstStmt *stmt);
void ast_program_free(AstProgram *program);
void ast_program_print(const AstProgram *program);

#endif /* ZPS_AST_H */
