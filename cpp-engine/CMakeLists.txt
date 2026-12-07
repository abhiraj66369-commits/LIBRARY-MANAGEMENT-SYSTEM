cmake_minimum_required(VERSION 3.10)
project(LmsCppEngine VERSION 2.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include_directories(include)

set(ENGINE_SOURCES
    src/Book.cpp
    src/User.cpp
    src/Student.cpp
    src/Librarian.cpp
    src/Transaction.cpp
    src/FileManager.cpp
    src/Library.cpp
    src/DatabaseManager.cpp
)

# Main CLI Executable
add_executable(lms_engine src/main.cpp ${ENGINE_SOURCES})

# Test Runner Executable
add_executable(test_runner tests/test_runner.cpp ${ENGINE_SOURCES})

set_target_properties(lms_engine PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/bin")
set_target_properties(test_runner PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/bin")

