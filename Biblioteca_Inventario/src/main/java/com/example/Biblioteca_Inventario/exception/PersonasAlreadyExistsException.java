package com.example.Biblioteca_Inventario.exception;

public class PersonasAlreadyExistsException extends RuntimeException {
	private String message;

    public PersonasAlreadyExistsException() {}

    public PersonasAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
