package com.example.Biblioteca_Inventario.exception;

public class DatosAlreadyExistsException extends RuntimeException {
    private String message;

    public DatosAlreadyExistsException() {}

    public DatosAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}