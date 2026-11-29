package com.example.Biblioteca_Inventario.exception;

public class ProcesosAlreadyExistsException extends RuntimeException {
    private String message;

    public ProcesosAlreadyExistsException() {}

    public ProcesosAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}