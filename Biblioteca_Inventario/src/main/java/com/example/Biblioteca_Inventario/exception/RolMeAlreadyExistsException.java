package com.example.Biblioteca_Inventario.exception;

public class RolMeAlreadyExistsException extends RuntimeException {
    private String message;

    public RolMeAlreadyExistsException() {}

    public RolMeAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}