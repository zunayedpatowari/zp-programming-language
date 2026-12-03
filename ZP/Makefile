CC ?= gcc
CFLAGS = -std=c11 -Wall -Wextra -pedantic -O2
LDFLAGS = -lm

SRC_DIR = src
BUILD_DIR = build
SRCS = $(SRC_DIR)/main.c \
       $(SRC_DIR)/lexer.c \
       $(SRC_DIR)/parser.c \
       $(SRC_DIR)/ast.c \
       $(SRC_DIR)/interpreter.c \
       $(SRC_DIR)/runtime.c

OBJS = $(patsubst $(SRC_DIR)/%.c,$(BUILD_DIR)/%.o,$(SRCS))

ifeq ($(OS),Windows_NT)
	TARGET = $(BUILD_DIR)/zp.exe
	MKDIR = if not exist $(BUILD_DIR) mkdir $(BUILD_DIR)
	RM = if exist $(BUILD_DIR) rmdir /s /q $(BUILD_DIR)
else
	TARGET = $(BUILD_DIR)/zp
	MKDIR = mkdir -p $(BUILD_DIR)
	RM = rm -rf $(BUILD_DIR)
endif

.PHONY: all clean test windows sanitize

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(CFLAGS) -o $@ $(OBJS) $(LDFLAGS)

$(BUILD_DIR)/%.o: $(SRC_DIR)/%.c
	$(MKDIR)
	$(CC) $(CFLAGS) -c $< -o $@

windows:
	@which x86_64-w64-mingw32-gcc >/dev/null 2>&1 || (echo "Error: MinGW-w64 (x86_64-w64-mingw32-gcc) is not installed in this environment." && exit 1)
	mkdir -p $(BUILD_DIR)
	x86_64-w64-mingw32-gcc $(CFLAGS) $(SRCS) -o $(BUILD_DIR)/zp.exe -lm

sanitize:
	mkdir -p $(BUILD_DIR)
	$(CC) -std=c11 -Wall -Wextra -pedantic -g -fsanitize=address,undefined $(SRCS) -o $(BUILD_DIR)/zp-sanitized $(LDFLAGS)

test: all
	python3 tests/run_tests.py

clean:
	$(RM)
