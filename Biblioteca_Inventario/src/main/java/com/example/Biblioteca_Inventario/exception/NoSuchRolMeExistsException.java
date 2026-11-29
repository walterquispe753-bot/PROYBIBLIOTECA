package com.example.Biblioteca_Inventario.exception;

public class NoSuchRolMeExistsException extends RuntimeException {
    private String message;

    public NoSuchRolMeExistsException() {}

    public NoSuchRolMeExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}