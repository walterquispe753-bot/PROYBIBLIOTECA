package com.example.Biblioteca_Inventario.exception;

public class NoSuchDatosExistsException extends RuntimeException {
    private String message;

    public NoSuchDatosExistsException() {}

    public NoSuchDatosExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}