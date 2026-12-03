#ifndef ZPS_INTERPRETER_H
#define ZPS_INTERPRETER_H

#include "ast.h"

int interpreter_execute(const AstProgram *program, const char *filename);
int interpreter_execute_traced(const AstProgram *program, const char *filename);

#endif /* ZPS_INTERPRETER_H */
