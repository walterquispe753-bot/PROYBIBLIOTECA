package com.example.Biblioteca_Inventario.exception;

public class NoSuchMenusExistsException extends RuntimeException {
    private String message;

    public NoSuchMenusExistsException() {}

    public NoSuchMenusExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}