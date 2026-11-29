package com.example.Biblioteca_Inventario.exception;

public class NoSuchRolUsuExistsException extends RuntimeException {
    private String message;

    public NoSuchRolUsuExistsException() {}

    public NoSuchRolUsuExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}