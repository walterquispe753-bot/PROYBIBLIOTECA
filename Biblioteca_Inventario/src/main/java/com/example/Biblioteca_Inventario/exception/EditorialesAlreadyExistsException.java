package com.example.Biblioteca_Inventario.exception;

public class EditorialesAlreadyExistsException extends RuntimeException {
	private String message;

    public EditorialesAlreadyExistsException() {}

    public EditorialesAlreadyExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
