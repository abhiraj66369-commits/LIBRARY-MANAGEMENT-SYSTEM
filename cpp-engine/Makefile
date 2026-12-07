# Makefile for Antigravity C++ LMS Core Engine
CXX = g++
CXXFLAGS = -std=c++14 -Wall -Wextra -O2 -Iinclude

SRCDIR = src
INCDIR = include
BINDIR = bin
TESTDIR = tests

SOURCES = $(SRCDIR)/Book.cpp \
          $(SRCDIR)/User.cpp \
          $(SRCDIR)/Student.cpp \
          $(SRCDIR)/Librarian.cpp \
          $(SRCDIR)/Transaction.cpp \
          $(SRCDIR)/FileManager.cpp \
          $(SRCDIR)/Library.cpp \
          $(SRCDIR)/DatabaseManager.cpp

MAIN_SRC = $(SRCDIR)/main.cpp
TEST_SRC = $(TESTDIR)/test_runner.cpp

ENGINE_BIN = $(BINDIR)/lms_engine.exe
TEST_BIN = $(BINDIR)/test_runner.exe

all: $(BINDIR) $(ENGINE_BIN) $(TEST_BIN)

$(BINDIR):
	mkdir -p $(BINDIR)

$(ENGINE_BIN): $(SOURCES) $(MAIN_SRC)
	$(CXX) $(CXXFLAGS) $^ -o $@

$(TEST_BIN): $(SOURCES) $(TEST_SRC)
	$(CXX) $(CXXFLAGS) $^ -o $@

test: $(TEST_BIN)
	$(TEST_BIN)

clean:
	rm -f $(BINDIR)/*.exe

.PHONY: all test clean

