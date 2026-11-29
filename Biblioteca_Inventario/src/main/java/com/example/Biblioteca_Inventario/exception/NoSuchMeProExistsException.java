package com.example.Biblioteca_Inventario.exception;

public class NoSuchMeProExistsException extends RuntimeException {
    private String message;

    public NoSuchMeProExistsException() {}

    public NoSuchMeProExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}