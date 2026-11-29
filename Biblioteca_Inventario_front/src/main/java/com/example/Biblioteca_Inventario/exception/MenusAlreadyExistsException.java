package com.example.Biblioteca_Inventario.exception;

public class MenusAlreadyExistsException extends RuntimeException {
    private String message;

    public MenusAlreadyExistsException() {}

    public MenusAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}