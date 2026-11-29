package com.example.Biblioteca_Inventario.exception;

public class MeProAlreadyExistsException extends RuntimeException {
    private String message;

    public MeProAlreadyExistsException() {}

    public MeProAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}