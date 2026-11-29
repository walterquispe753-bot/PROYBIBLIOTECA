package com.example.Biblioteca_Inventario.exception;

public class RolesAlreadyExistsException extends RuntimeException {
    private String message;

    public RolesAlreadyExistsException() {}

    public RolesAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}