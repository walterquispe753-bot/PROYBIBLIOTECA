package com.example.Biblioteca_Inventario.Service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.example.Biblioteca_Inventario.model.Ejemplares;
import com.example.Biblioteca_Inventario.model.Textos;
import com.example.Biblioteca_Inventario.repository.EjemplaresRepo;
import com.example.Biblioteca_Inventario.repository.TextosRepo;

@ExtendWith(MockitoExtension.class)
class EjemplaresServiceTest {

    @Mock
    private EjemplaresRepo ejemplaresRepo;

    @Mock
    private TextosRepo textosRepo;

    @InjectMocks
    private EjemplaresService service;

    @Test
    void reactivatingExemplarAlsoReactivatesItsText() {
        Ejemplares ejemplarInactivo = new Ejemplares();
        ejemplarInactivo.setCodinv(3);
        ejemplarInactivo.setCodt(8);
        ejemplarInactivo.setEstado(0);
        when(ejemplaresRepo.findById(3)).thenReturn(Optional.of(ejemplarInactivo));
        when(ejemplaresRepo.save(any(Ejemplares.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        Textos textoInactivo = new Textos();
        textoInactivo.setCodt(8);
        textoInactivo.setEstado(0);
        when(textosRepo.findById(8)).thenReturn(Optional.of(textoInactivo));

        Ejemplares ejemplarHabilitado = new Ejemplares();
        ejemplarHabilitado.setCodinv(3);
        ejemplarHabilitado.setCodt(8);
        ejemplarHabilitado.setEstado(1);

        Ejemplares resultado = service.actualizar(3, ejemplarHabilitado);

        assertEquals(1, resultado.getEstado());
        assertEquals(1, textoInactivo.getEstado());
        verify(textosRepo).save(textoInactivo);
    }
}
