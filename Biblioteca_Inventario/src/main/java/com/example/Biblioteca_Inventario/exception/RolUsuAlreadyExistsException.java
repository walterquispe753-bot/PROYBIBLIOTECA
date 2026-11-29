package com.example.Biblioteca_Inventario.exception;

public class RolUsuAlreadyExistsException extends RuntimeException {
    private String message;

    public RolUsuAlreadyExistsException() {}

    public RolUsuAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}