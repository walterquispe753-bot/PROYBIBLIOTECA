package com.example.Biblioteca_Inventario.exception;

public class NoSuchProcesosExistsException extends RuntimeException {
    private String message;

    public NoSuchProcesosExistsException() {}

    public NoSuchProcesosExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}