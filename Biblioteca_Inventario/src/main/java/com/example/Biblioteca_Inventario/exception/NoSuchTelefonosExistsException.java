package com.example.Biblioteca_Inventario.exception;

public class NoSuchTelefonosExistsException extends RuntimeException {
    private String message;

    public NoSuchTelefonosExistsException() {}

    public NoSuchTelefonosExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}