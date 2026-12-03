#ifndef ZPS_PARSER_H
#define ZPS_PARSER_H

#include "ast.h"
#include "lexer.h"

int parser_parse(const TokenList *tokens, const char *filename, AstProgram *out_program);

#endif /* ZPS_PARSER_H */
