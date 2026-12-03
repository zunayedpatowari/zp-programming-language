#ifndef ZPS_LEXER_H
#define ZPS_LEXER_H

#include <stddef.h>

typedef enum {
    TOK_EOF = 0,
    TOK_ERROR,

    /* Literals */
    TOK_NUMBER,
    TOK_STRING,
    TOK_IDENTIFIER,

    /* Keywords */
    TOK_LET,
    TOK_SAY,
    TOK_IF,
    TOK_ELSE,
    TOK_REPEAT,
    TOK_FUNCTION,
    TOK_RETURN,
    TOK_TRUE,
    TOK_FALSE,
    TOK_NULL,
    TOK_AND,
    TOK_OR,
    TOK_NOT,

    /* Operators */
    TOK_PLUS,
    TOK_MINUS,
    TOK_STAR,
    TOK_SLASH,
    TOK_PERCENT,
    TOK_ASSIGN,
    TOK_EQ,
    TOK_NEQ,
    TOK_LT,
    TOK_LTE,
    TOK_GT,
    TOK_GTE,

    /* Punctuation */
    TOK_LPAREN,
    TOK_RPAREN,
    TOK_LBRACE,
    TOK_RBRACE,
    TOK_COMMA,
    TOK_SEMICOLON
} TokenType;

typedef struct {
    TokenType type;
    char *lexeme;
    double number_value;
    int line;
    int column;
} Token;

typedef struct {
    Token *items;
    size_t count;
    size_t capacity;
} TokenList;

int lexer_tokenize(const char *source, const char *filename, TokenList *out_tokens);
void token_list_free(TokenList *list);
const char *token_type_name(TokenType type);
void token_list_print(const TokenList *list);

#endif /* ZPS_LEXER_H */
