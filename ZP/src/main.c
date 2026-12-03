#include "ast.h"
#include "interpreter.h"
#include "lexer.h"
#include "parser.h"
#include "runtime.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef enum {
    MODE_RUN = 0,
    MODE_TOKENS,
    MODE_AST,
    MODE_CHECK,
    MODE_TRACE
} CliMode;

static void print_version(void) {
    printf("ZP %s\n", ZPS_VERSION);
    printf("Created by %s\n", ZPS_CREATOR);
    printf("%s\n", ZPS_TAGLINE);
}

static void print_help(const char *prog) {
    const char *cmd = (prog && prog[0]) ? prog : "zp";
    printf("ZP %s - %s\n", ZPS_VERSION, ZPS_TAGLINE);
    printf("Creator: %s\n\n", ZPS_CREATOR);
    printf("Usage:\n");
    printf("  %s <file.zp>            Run a ZP source file\n", cmd);
    printf("  %s run <file.zp>        Run a ZP source file\n", cmd);
    printf("  %s --tokens <file.zp>   Print lexer token stream\n", cmd);
    printf("  %s --ast <file.zp>      Print parsed Abstract Syntax Tree\n", cmd);
    printf("  %s --check <file.zp>    Check syntax without executing\n", cmd);
    printf("  %s --trace <file.zp>    Emit structured JSON execution trace\n", cmd);
    printf("  %s --version, -v        Show version information\n", cmd);
    printf("  %s --help, -h           Show this help message\n", cmd);
}

static int execute_file(const char *filepath, CliMode mode) {
    char err_buf[512];
    size_t len = 0;
    char *source = zps_read_file(filepath, &len, err_buf, sizeof(err_buf));
    if (!source) {
        fprintf(stderr, "IOError: %s\n", err_buf);
        return ZPS_ERR_IO;
    }

    TokenList tokens;
    if (lexer_tokenize(source, filepath, &tokens) != ZPS_OK) {
        free(source);
        return ZPS_ERR_SYNTAX;
    }

    if (mode == MODE_TOKENS) {
        token_list_print(&tokens);
        token_list_free(&tokens);
        free(source);
        return ZPS_OK;
    }

    AstProgram program;
    if (parser_parse(&tokens, filepath, &program) != ZPS_OK) {
        token_list_free(&tokens);
        free(source);
        return ZPS_ERR_SYNTAX;
    }

    token_list_free(&tokens);
    free(source);

    if (mode == MODE_AST) {
        ast_program_print(&program);
        ast_program_free(&program);
        return ZPS_OK;
    }

    if (mode == MODE_CHECK) {
        printf("Syntax OK: %s\n", filepath);
        ast_program_free(&program);
        return ZPS_OK;
    }

    int status = (mode == MODE_TRACE)
                     ? interpreter_execute_traced(&program, filepath)
                     : interpreter_execute(&program, filepath);
    ast_program_free(&program);
    return status;
}

int main(int argc, char **argv) {
    if (argc < 2) {
        print_help("zp");
        return ZPS_ERR_IO;
    }

    const char *arg1 = argv[1];

    if (strcmp(arg1, "--version") == 0 || strcmp(arg1, "-v") == 0) {
        print_version();
        return ZPS_OK;
    }

    if (strcmp(arg1, "--help") == 0 || strcmp(arg1, "-h") == 0) {
        print_help("zp");
        return ZPS_OK;
    }

    if (strcmp(arg1, "run") == 0) {
        if (argc < 3) {
            fprintf(stderr, "CLIError: Missing source file after 'run'. Usage: zp run <file.zp>\n");
            return ZPS_ERR_IO;
        }
        return execute_file(argv[2], MODE_RUN);
    }

    if (strcmp(arg1, "--tokens") == 0) {
        if (argc < 3) {
            fprintf(stderr, "CLIError: Missing source file after '--tokens'.\n");
            return ZPS_ERR_IO;
        }
        return execute_file(argv[2], MODE_TOKENS);
    }

    if (strcmp(arg1, "--ast") == 0) {
        if (argc < 3) {
            fprintf(stderr, "CLIError: Missing source file after '--ast'.\n");
            return ZPS_ERR_IO;
        }
        return execute_file(argv[2], MODE_AST);
    }

    if (strcmp(arg1, "--check") == 0) {
        if (argc < 3) {
            fprintf(stderr, "CLIError: Missing source file after '--check'.\n");
            return ZPS_ERR_IO;
        }
        return execute_file(argv[2], MODE_CHECK);
    }

    if (strcmp(arg1, "--trace") == 0) {
        if (argc < 3) {
            fprintf(stderr, "CLIError: Missing source file after '--trace'.\n");
            return ZPS_ERR_IO;
        }
        return execute_file(argv[2], MODE_TRACE);
    }

    if (arg1[0] == '-') {
        fprintf(stderr, "CLIError: Unknown option '%s'. Run 'zp --help' for usage.\n", arg1);
        return ZPS_ERR_IO;
    }

    return execute_file(arg1, MODE_RUN);
}
