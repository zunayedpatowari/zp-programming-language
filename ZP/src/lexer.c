#include "lexer.h"
#include "runtime.h"
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    const char *src;
    const char *filename;
    size_t pos;
    int line;
    int column;
} Lexer;

static void token_list_push(TokenList *list, Token tok) {
    if (list->count == list->capacity) {
        size_t next_cap = list->capacity ? list->capacity * 2 : 32;
        Token *next = (Token *)realloc(list->items, next_cap * sizeof(Token));
        if (!next) {
            fprintf(stderr, "FatalError: Out of memory.\n");
            exit(1);
        }
        list->items = next;
        list->capacity = next_cap;
    }
    list->items[list->count++] = tok;
}

static Token make_token(TokenType type, char *lexeme, double num_val, int line, int col) {
    Token t;
    t.type = type;
    t.lexeme = lexeme;
    t.number_value = num_val;
    t.line = line;
    t.column = col;
    return t;
}

static char peek(const Lexer *lx) {
    return lx->src[lx->pos];
}

static char peek_next(const Lexer *lx) {
    if (lx->src[lx->pos] == '\0') {
        return '\0';
    }
    return lx->src[lx->pos + 1];
}

static char advance(Lexer *lx) {
    char c = lx->src[lx->pos++];
    if (c == '\n') {
        lx->line++;
        lx->column = 1;
    } else {
        lx->column++;
    }
    return c;
}

static TokenType keyword_or_ident(const char *word) {
    if (strcmp(word, "let") == 0) return TOK_LET;
    if (strcmp(word, "say") == 0) return TOK_SAY;
    if (strcmp(word, "if") == 0) return TOK_IF;
    if (strcmp(word, "else") == 0) return TOK_ELSE;
    if (strcmp(word, "repeat") == 0) return TOK_REPEAT;
    if (strcmp(word, "function") == 0) return TOK_FUNCTION;
    if (strcmp(word, "return") == 0) return TOK_RETURN;
    if (strcmp(word, "true") == 0) return TOK_TRUE;
    if (strcmp(word, "false") == 0) return TOK_FALSE;
    if (strcmp(word, "null") == 0) return TOK_NULL;
    if (strcmp(word, "and") == 0) return TOK_AND;
    if (strcmp(word, "or") == 0) return TOK_OR;
    if (strcmp(word, "not") == 0) return TOK_NOT;
    return TOK_IDENTIFIER;
}

int lexer_tokenize(const char *source, const char *filename, TokenList *out_tokens) {
    out_tokens->items = NULL;
    out_tokens->count = 0;
    out_tokens->capacity = 0;

    Lexer lx;
    lx.src = source ? source : "";
    lx.filename = filename ? filename : "<input>";
    lx.pos = 0;
    lx.line = 1;
    lx.column = 1;

    while (peek(&lx) != '\0') {
        char c = peek(&lx);

        /* Skip whitespace */
        if (c == ' ' || c == '\t' || c == '\r' || c == '\n') {
            advance(&lx);
            continue;
        }

        /* Single-line comment */
        if (c == '/' && peek_next(&lx) == '/') {
            advance(&lx);
            advance(&lx);
            while (peek(&lx) != '\0' && peek(&lx) != '\n') {
                advance(&lx);
            }
            continue;
        }

        /* Block comment */
        if (c == '/' && peek_next(&lx) == '*') {
            int start_line = lx.line;
            int start_col = lx.column;
            advance(&lx);
            advance(&lx);
            int closed = 0;
            while (peek(&lx) != '\0') {
                if (peek(&lx) == '*' && peek_next(&lx) == '/') {
                    advance(&lx);
                    advance(&lx);
                    closed = 1;
                    break;
                }
                advance(&lx);
            }
            if (!closed) {
                zps_report_error("SyntaxError", lx.filename, start_line, start_col,
                                 "Unterminated block comment");
                token_list_free(out_tokens);
                return ZPS_ERR_SYNTAX;
            }
            continue;
        }

        int tok_line = lx.line;
        int tok_col = lx.column;

        /* String literal */
        if (c == '"') {
            advance(&lx); /* consume opening quote */
            size_t cap = 32;
            size_t len = 0;
            char *buf = (char *)malloc(cap);
            if (!buf) {
                fprintf(stderr, "FatalError: Out of memory.\n");
                exit(1);
            }

            int terminated = 0;
            while (peek(&lx) != '\0') {
                char sc = peek(&lx);
                if (sc == '"') {
                    advance(&lx);
                    terminated = 1;
                    break;
                }
                if (sc == '\n' || sc == '\r') {
                    break;
                }
                if (sc == '\\') {
                    int esc_line = lx.line;
                    int esc_col = lx.column;
                    advance(&lx);
                    char next = peek(&lx);
                    if (next == '\0' || next == '\n') {
                        break;
                    }
                    advance(&lx);
                    switch (next) {
                        case 'n': sc = '\n'; break;
                        case 't': sc = '\t'; break;
                        case 'r': sc = '\r'; break;
                        case '"': sc = '"'; break;
                        case '\\': sc = '\\'; break;
                        default:
                            free(buf);
                            zps_report_error("SyntaxError", lx.filename, esc_line, esc_col,
                                             "Unknown escape sequence '\\%c'", next);
                            token_list_free(out_tokens);
                            return ZPS_ERR_SYNTAX;
                    }
                } else {
                    sc = advance(&lx);
                }

                if (len + 1 >= cap) {
                    cap *= 2;
                    char *nbuf = (char *)realloc(buf, cap);
                    if (!nbuf) {
                        free(buf);
                        fprintf(stderr, "FatalError: Out of memory.\n");
                        exit(1);
                    }
                    buf = nbuf;
                }
                buf[len++] = sc;
            }

            if (!terminated) {
                free(buf);
                zps_report_error("SyntaxError", lx.filename, tok_line, tok_col,
                                 "Unterminated string literal");
                token_list_free(out_tokens);
                return ZPS_ERR_SYNTAX;
            }
            buf[len] = '\0';
            token_list_push(out_tokens, make_token(TOK_STRING, buf, 0.0, tok_line, tok_col));
            continue;
        }

        /* Number literal */
        if (isdigit((unsigned char)c)) {
            size_t start = lx.pos;
            while (isdigit((unsigned char)peek(&lx))) {
                advance(&lx);
            }
            if (peek(&lx) == '.') {
                if (!isdigit((unsigned char)peek_next(&lx))) {
                    zps_report_error("SyntaxError", lx.filename, lx.line, lx.column,
                                     "Invalid number literal: expected digit after '.'");
                    token_list_free(out_tokens);
                    return ZPS_ERR_SYNTAX;
                }
                advance(&lx);
                while (isdigit((unsigned char)peek(&lx))) {
                    advance(&lx);
                }
            }
            if (isalpha((unsigned char)peek(&lx)) || peek(&lx) == '_') {
                zps_report_error("SyntaxError", lx.filename, lx.line, lx.column,
                                 "Unexpected character '%c' in number literal", peek(&lx));
                token_list_free(out_tokens);
                return ZPS_ERR_SYNTAX;
            }
            size_t len = lx.pos - start;
            char *lexeme = zps_strndup(lx.src + start, len);
            double val = strtod(lexeme, NULL);
            token_list_push(out_tokens, make_token(TOK_NUMBER, lexeme, val, tok_line, tok_col));
            continue;
        }

        /* Identifier or keyword */
        if (isalpha((unsigned char)c) || c == '_') {
            size_t start = lx.pos;
            while (isalnum((unsigned char)peek(&lx)) || peek(&lx) == '_') {
                advance(&lx);
            }
            size_t len = lx.pos - start;
            char *lexeme = zps_strndup(lx.src + start, len);
            TokenType kw = keyword_or_ident(lexeme);
            token_list_push(out_tokens, make_token(kw, lexeme, 0.0, tok_line, tok_col));
            continue;
        }

        /* Two-character operators */
        if (c == '=' && peek_next(&lx) == '=') {
            advance(&lx); advance(&lx);
            token_list_push(out_tokens, make_token(TOK_EQ, zps_strdup("=="), 0.0, tok_line, tok_col));
            continue;
        }
        if (c == '!' && peek_next(&lx) == '=') {
            advance(&lx); advance(&lx);
            token_list_push(out_tokens, make_token(TOK_NEQ, zps_strdup("!="), 0.0, tok_line, tok_col));
            continue;
        }
        if (c == '<' && peek_next(&lx) == '=') {
            advance(&lx); advance(&lx);
            token_list_push(out_tokens, make_token(TOK_LTE, zps_strdup("<="), 0.0, tok_line, tok_col));
            continue;
        }
        if (c == '>' && peek_next(&lx) == '=') {
            advance(&lx); advance(&lx);
            token_list_push(out_tokens, make_token(TOK_GTE, zps_strdup(">="), 0.0, tok_line, tok_col));
            continue;
        }

        /* Single-character operators and punctuation */
        advance(&lx);
        switch (c) {
            case '+': token_list_push(out_tokens, make_token(TOK_PLUS, zps_strdup("+"), 0.0, tok_line, tok_col)); break;
            case '-': token_list_push(out_tokens, make_token(TOK_MINUS, zps_strdup("-"), 0.0, tok_line, tok_col)); break;
            case '*': token_list_push(out_tokens, make_token(TOK_STAR, zps_strdup("*"), 0.0, tok_line, tok_col)); break;
            case '/': token_list_push(out_tokens, make_token(TOK_SLASH, zps_strdup("/"), 0.0, tok_line, tok_col)); break;
            case '%': token_list_push(out_tokens, make_token(TOK_PERCENT, zps_strdup("%"), 0.0, tok_line, tok_col)); break;
            case '=': token_list_push(out_tokens, make_token(TOK_ASSIGN, zps_strdup("="), 0.0, tok_line, tok_col)); break;
            case '<': token_list_push(out_tokens, make_token(TOK_LT, zps_strdup("<"), 0.0, tok_line, tok_col)); break;
            case '>': token_list_push(out_tokens, make_token(TOK_GT, zps_strdup(">"), 0.0, tok_line, tok_col)); break;
            case '(': token_list_push(out_tokens, make_token(TOK_LPAREN, zps_strdup("("), 0.0, tok_line, tok_col)); break;
            case ')': token_list_push(out_tokens, make_token(TOK_RPAREN, zps_strdup(")"), 0.0, tok_line, tok_col)); break;
            case '{': token_list_push(out_tokens, make_token(TOK_LBRACE, zps_strdup("{"), 0.0, tok_line, tok_col)); break;
            case '}': token_list_push(out_tokens, make_token(TOK_RBRACE, zps_strdup("}"), 0.0, tok_line, tok_col)); break;
            case ',': token_list_push(out_tokens, make_token(TOK_COMMA, zps_strdup(","), 0.0, tok_line, tok_col)); break;
            case ';': token_list_push(out_tokens, make_token(TOK_SEMICOLON, zps_strdup(";"), 0.0, tok_line, tok_col)); break;
            case '!':
                zps_report_error("SyntaxError", lx.filename, tok_line, tok_col,
                                 "Unexpected character '!' (use 'not' or '!=')");
                token_list_free(out_tokens);
                return ZPS_ERR_SYNTAX;
            default:
                zps_report_error("SyntaxError", lx.filename, tok_line, tok_col,
                                 "Unexpected character '%c'", c);
                token_list_free(out_tokens);
                return ZPS_ERR_SYNTAX;
        }
    }

    token_list_push(out_tokens, make_token(TOK_EOF, zps_strdup("EOF"), 0.0, lx.line, lx.column));
    return ZPS_OK;
}

void token_list_free(TokenList *list) {
    if (!list) {
        return;
    }
    for (size_t i = 0; i < list->count; i++) {
        free(list->items[i].lexeme);
    }
    free(list->items);
    list->items = NULL;
    list->count = 0;
    list->capacity = 0;
}

const char *token_type_name(TokenType type) {
    switch (type) {
        case TOK_EOF: return "EOF";
        case TOK_ERROR: return "ERROR";
        case TOK_NUMBER: return "NUMBER";
        case TOK_STRING: return "STRING";
        case TOK_IDENTIFIER: return "IDENTIFIER";
        case TOK_LET: return "LET";
        case TOK_SAY: return "SAY";
        case TOK_IF: return "IF";
        case TOK_ELSE: return "ELSE";
        case TOK_REPEAT: return "REPEAT";
        case TOK_FUNCTION: return "FUNCTION";
        case TOK_RETURN: return "RETURN";
        case TOK_TRUE: return "TRUE";
        case TOK_FALSE: return "FALSE";
        case TOK_NULL: return "NULL";
        case TOK_AND: return "AND";
        case TOK_OR: return "OR";
        case TOK_NOT: return "NOT";
        case TOK_PLUS: return "PLUS";
        case TOK_MINUS: return "MINUS";
        case TOK_STAR: return "STAR";
        case TOK_SLASH: return "SLASH";
        case TOK_PERCENT: return "PERCENT";
        case TOK_ASSIGN: return "ASSIGN";
        case TOK_EQ: return "EQ";
        case TOK_NEQ: return "NEQ";
        case TOK_LT: return "LT";
        case TOK_LTE: return "LTE";
        case TOK_GT: return "GT";
        case TOK_GTE: return "GTE";
        case TOK_LPAREN: return "LPAREN";
        case TOK_RPAREN: return "RPAREN";
        case TOK_LBRACE: return "LBRACE";
        case TOK_RBRACE: return "RBRACE";
        case TOK_COMMA: return "COMMA";
        case TOK_SEMICOLON: return "SEMICOLON";
    }
    return "UNKNOWN";
}

void token_list_print(const TokenList *list) {
    for (size_t i = 0; i < list->count; i++) {
        const Token *t = &list->items[i];
        printf("[%d:%d] %-12s %s\n", t->line, t->column, token_type_name(t->type), t->lexeme ? t->lexeme : "");
    }
}
