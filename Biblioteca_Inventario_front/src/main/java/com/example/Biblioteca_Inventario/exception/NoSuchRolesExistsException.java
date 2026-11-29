package com.example.Biblioteca_Inventario.exception;

public class NoSuchRolesExistsException extends RuntimeException {
    private String message;

    public NoSuchRolesExistsException() {}

    public NoSuchRolesExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}