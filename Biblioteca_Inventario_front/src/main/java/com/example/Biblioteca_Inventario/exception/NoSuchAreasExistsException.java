package com.example.Biblioteca_Inventario.exception;

public class NoSuchAreasExistsException  extends RuntimeException {
	private String message;

    public NoSuchAreasExistsException() {}

    public NoSuchAreasExistsException(String msg) {
        super(msg);
        this.message = msg;
    }
}
