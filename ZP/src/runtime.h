#ifndef ZPS_RUNTIME_H
#define ZPS_RUNTIME_H

#include <stddef.h>

#define ZPS_VERSION "0.1.0"
#define ZPS_CREATOR "Md Zunayed Hossain Patowari"
#define ZPS_TAGLINE "Your Logic. Your Language."

typedef enum {
    ZPS_OK = 0,
    ZPS_ERR_IO = 1,
    ZPS_ERR_SYNTAX = 2,
    ZPS_ERR_RUNTIME = 3
} ZpsStatus;

typedef enum {
    VAL_NULL,
    VAL_NUMBER,
    VAL_BOOL,
    VAL_STRING,
    VAL_FUNCTION
} ValueType;

struct AstStmt;
struct Env;

typedef struct {
    ValueType type;
    double number;
    int boolean;
    char *string;
    struct AstStmt *func_decl;
    struct Env *closure;
} Value;

typedef struct EnvEntry {
    char *name;
    Value value;
} EnvEntry;

typedef struct Env {
    struct Env *parent;
    EnvEntry *entries;
    size_t count;
    size_t capacity;
    int ref_count;
} Env;

/* Portable string helpers */
char *zps_strdup(const char *s);
char *zps_strndup(const char *s, size_t len);

/* Source reader */
char *zps_read_file(const char *path, size_t *out_len, char *err_buf, size_t err_size);

/* Error reporting */
void zps_report_error(const char *category, const char *filename, int line, int column, const char *fmt, ...);

/* Value lifecycle */
Value val_null(void);
Value val_number(double n);
Value val_bool(int b);
Value val_string(const char *s);
Value val_string_len(const char *s, size_t len);
Value val_function(struct AstStmt *decl, struct Env *closure);
Value val_copy(const Value *v);
void val_free(Value *v);

int val_is_truthy(const Value *v);
char *val_to_cstr(const Value *v);
void val_print(const Value *v);

/* Environment / Variable Storage */
Env *env_new(Env *parent);
void env_retain(Env *env);
void env_release(Env *env);
int env_define(Env *env, const char *name, const Value *value);
int env_assign(Env *env, const char *name, const Value *value);
int env_get(Env *env, const char *name, Value *out_val);

#endif /* ZPS_RUNTIME_H */
