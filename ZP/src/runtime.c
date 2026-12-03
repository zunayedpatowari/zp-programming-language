#include "runtime.h"
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void *xmalloc(size_t size) {
    void *ptr = malloc(size ? size : 1);
    if (!ptr) {
        fprintf(stderr, "FatalError: Out of memory.\n");
        exit(1);
    }
    return ptr;
}

static void *xrealloc(void *ptr, size_t size) {
    void *next = realloc(ptr, size ? size : 1);
    if (!next) {
        fprintf(stderr, "FatalError: Out of memory.\n");
        exit(1);
    }
    return next;
}

char *zps_strdup(const char *s) {
    if (!s) {
        return NULL;
    }
    size_t len = strlen(s);
    char *copy = (char *)xmalloc(len + 1);
    memcpy(copy, s, len + 1);
    return copy;
}

char *zps_strndup(const char *s, size_t len) {
    if (!s) {
        return NULL;
    }
    char *copy = (char *)xmalloc(len + 1);
    memcpy(copy, s, len);
    copy[len] = '\0';
    return copy;
}

char *zps_read_file(const char *path, size_t *out_len, char *err_buf, size_t err_size) {
    FILE *fp = fopen(path, "rb");
    if (!fp) {
        if (err_buf && err_size > 0) {
            snprintf(err_buf, err_size, "Could not open file '%s'.", path ? path : "");
        }
        return NULL;
    }

    if (fseek(fp, 0, SEEK_END) != 0) {
        fclose(fp);
        if (err_buf && err_size > 0) {
            snprintf(err_buf, err_size, "Could not seek file '%s'.", path);
        }
        return NULL;
    }

    long file_size = ftell(fp);
    if (file_size < 0) {
        fclose(fp);
        if (err_buf && err_size > 0) {
            snprintf(err_buf, err_size, "Could not determine size of file '%s'.", path);
        }
        return NULL;
    }

    if (fseek(fp, 0, SEEK_SET) != 0) {
        fclose(fp);
        if (err_buf && err_size > 0) {
            snprintf(err_buf, err_size, "Could not rewind file '%s'.", path);
        }
        return NULL;
    }

    size_t size = (size_t)file_size;
    char *buffer = (char *)xmalloc(size + 1);
    size_t read_bytes = fread(buffer, 1, size, fp);
    fclose(fp);

    if (read_bytes != size) {
        free(buffer);
        if (err_buf && err_size > 0) {
            snprintf(err_buf, err_size, "Failed while reading file '%s'.", path);
        }
        return NULL;
    }
    buffer[size] = '\0';

    /* Strip UTF-8 BOM if present */
    if (size >= 3 &&
        (unsigned char)buffer[0] == 0xEF &&
        (unsigned char)buffer[1] == 0xBB &&
        (unsigned char)buffer[2] == 0xBF) {
        memmove(buffer, buffer + 3, size - 3 + 1);
        size -= 3;
    }

    if (out_len) {
        *out_len = size;
    }
    return buffer;
}

void zps_report_error(const char *category, const char *filename, int line, int column, const char *fmt, ...) {
    va_list args;
    fprintf(stderr, "%s: ", category ? category : "Error");
    va_start(args, fmt);
    vfprintf(stderr, fmt, args);
    va_end(args);

    if (line > 0) {
        fprintf(stderr, " in %s at line %d, column %d.\n",
                filename ? filename : "<input>", line, column > 0 ? column : 1);
    } else {
        fprintf(stderr, "\n");
    }
}

Value val_null(void) {
    Value v;
    v.type = VAL_NULL;
    v.number = 0.0;
    v.boolean = 0;
    v.string = NULL;
    v.func_decl = NULL;
    v.closure = NULL;
    return v;
}

Value val_number(double n) {
    Value v = val_null();
    v.type = VAL_NUMBER;
    v.number = (n == 0.0) ? 0.0 : n;
    return v;
}

Value val_bool(int b) {
    Value v = val_null();
    v.type = VAL_BOOL;
    v.boolean = b ? 1 : 0;
    return v;
}

Value val_string(const char *s) {
    Value v = val_null();
    v.type = VAL_STRING;
    v.string = zps_strdup(s ? s : "");
    return v;
}

Value val_string_len(const char *s, size_t len) {
    Value v = val_null();
    v.type = VAL_STRING;
    v.string = zps_strndup(s ? s : "", len);
    return v;
}

Value val_function(struct AstStmt *decl, struct Env *closure) {
    Value v = val_null();
    v.type = VAL_FUNCTION;
    v.func_decl = decl;
    v.closure = closure;
    if (closure) {
        env_retain(closure);
    }
    return v;
}

Value val_copy(const Value *v) {
    if (!v) {
        return val_null();
    }
    switch (v->type) {
        case VAL_NULL:
            return val_null();
        case VAL_NUMBER:
            return val_number(v->number);
        case VAL_BOOL:
            return val_bool(v->boolean);
        case VAL_STRING:
            return val_string(v->string);
        case VAL_FUNCTION:
            return val_function(v->func_decl, v->closure);
    }
    return val_null();
}

void val_free(Value *v) {
    if (!v) {
        return;
    }
    if (v->type == VAL_STRING && v->string) {
        free(v->string);
        v->string = NULL;
    } else if (v->type == VAL_FUNCTION && v->closure) {
        env_release(v->closure);
        v->closure = NULL;
    }
    v->type = VAL_NULL;
    v->number = 0.0;
    v->boolean = 0;
    v->func_decl = NULL;
}

int val_is_truthy(const Value *v) {
    if (!v) {
        return 0;
    }
    switch (v->type) {
        case VAL_NULL:
            return 0;
        case VAL_BOOL:
            return v->boolean != 0;
        case VAL_NUMBER:
            return v->number != 0.0 && !isnan(v->number);
        case VAL_STRING:
            return v->string && v->string[0] != '\0';
        case VAL_FUNCTION:
            return 1;
    }
    return 0;
}

char *val_to_cstr(const Value *v) {
    char buf[64];
    if (!v) {
        return zps_strdup("null");
    }
    switch (v->type) {
        case VAL_NULL:
            return zps_strdup("null");
        case VAL_BOOL:
            return zps_strdup(v->boolean ? "true" : "false");
        case VAL_NUMBER: {
            double n = (v->number == 0.0) ? 0.0 : v->number;
            snprintf(buf, sizeof(buf), "%.15g", n);
            return zps_strdup(buf);
        }
        case VAL_STRING:
            return zps_strdup(v->string ? v->string : "");
        case VAL_FUNCTION:
            return zps_strdup("<function>");
    }
    return zps_strdup("null");
}

void val_print(const Value *v) {
    char *s = val_to_cstr(v);
    fputs(s, stdout);
    free(s);
}

Env *env_new(Env *parent) {
    Env *env = (Env *)xmalloc(sizeof(Env));
    env->parent = parent;
    if (parent) {
        env_retain(parent);
    }
    env->entries = NULL;
    env->count = 0;
    env->capacity = 0;
    env->ref_count = 1;
    return env;
}

void env_retain(Env *env) {
    if (env) {
        env->ref_count++;
    }
}

void env_release(Env *env) {
    if (!env) {
        return;
    }
    env->ref_count--;
    if (env->ref_count > 0) {
        return;
    }
    for (size_t i = 0; i < env->count; i++) {
        free(env->entries[i].name);
        val_free(&env->entries[i].value);
    }
    free(env->entries);
    if (env->parent) {
        env_release(env->parent);
    }
    free(env);
}

int env_define(Env *env, const char *name, const Value *value) {
    if (!env || !name) {
        return -1;
    }
    for (size_t i = 0; i < env->count; i++) {
        if (strcmp(env->entries[i].name, name) == 0) {
            return -1;
        }
    }
    if (env->count == env->capacity) {
        env->capacity = env->capacity ? env->capacity * 2 : 8;
        env->entries = (EnvEntry *)xrealloc(env->entries, env->capacity * sizeof(EnvEntry));
    }
    env->entries[env->count].name = zps_strdup(name);
    env->entries[env->count].value = val_copy(value);
    env->count++;
    return 0;
}

int env_assign(Env *env, const char *name, const Value *value) {
    for (Env *cur = env; cur != NULL; cur = cur->parent) {
        for (size_t i = 0; i < cur->count; i++) {
            if (strcmp(cur->entries[i].name, name) == 0) {
                Value copied = val_copy(value);
                val_free(&cur->entries[i].value);
                cur->entries[i].value = copied;
                return 0;
            }
        }
    }
    return -1;
}

int env_get(Env *env, const char *name, Value *out_val) {
    for (Env *cur = env; cur != NULL; cur = cur->parent) {
        for (size_t i = 0; i < cur->count; i++) {
            if (strcmp(cur->entries[i].name, name) == 0) {
                if (out_val) {
                    *out_val = val_copy(&cur->entries[i].value);
                }
                return 0;
            }
        }
    }
    return -1;
}
