package com.example.Biblioteca_Inventario.exception;

public class TelefonosAlreadyExistsException extends RuntimeException {
    private String message;

    public TelefonosAlreadyExistsException() {}

    public TelefonosAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}