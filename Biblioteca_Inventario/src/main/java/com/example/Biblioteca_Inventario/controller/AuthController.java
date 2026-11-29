package com.example.Biblioteca_Inventario.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.example.Biblioteca_Inventario.model.Datos;
import com.example.Biblioteca_Inventario.model.Personas;
import com.example.Biblioteca_Inventario.model.Usuarios;
import com.example.Biblioteca_Inventario.model.Dto.AuthResponseDTO;
import com.example.Biblioteca_Inventario.model.Dto.LoginRequestDTO;
import com.example.Biblioteca_Inventario.model.Dto.RegisterRequestDTO;
import com.example.Biblioteca_Inventario.repository.DatosRepo;
import com.example.Biblioteca_Inventario.repository.PersonasRepo;
import com.example.Biblioteca_Inventario.repository.UsuariosRepo;
import com.example.Biblioteca_Inventario.repository.RolUsuRepo;
import com.example.Biblioteca_Inventario.repository.MenusRepo;
import com.example.Biblioteca_Inventario.security.jwt.JwtUtils;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UsuariosRepo usuariosRepo;

    @Autowired
    private PersonasRepo personasRepo;

    @Autowired
    private DatosRepo datosRepo;

    @Autowired
    private RolUsuRepo rolUsuRepo;

    @Autowired
    private MenusRepo menusRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(@Valid @RequestBody LoginRequestDTO loginDTO) {
        try {
            Usuarios usuario = usuariosRepo.findByLogin(loginDTO.getLogin()).orElse(null);

            if (usuario != null) {
                if (usuario.getEstado() != null && usuario.getEstado() == 0) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                            buildErrorResponse("Acceso restringido: Su cuenta de usuario se encuentra inactiva.")
                    );
                }

                if (usuario.getPersonas() != null && usuario.getPersonas().getEstado() != null && usuario.getPersonas().getEstado() == 0) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                            buildErrorResponse("Acceso restringido: La persona asociada se encuentra inactiva.")
                    );
                }
            }

            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(loginDTO.getLogin(), loginDTO.getPasswd())
            );

            String token = jwtUtils.generateToken(authentication.getName());
            AuthResponseDTO response = construirAuthResponse(authentication.getName(), token, "Inicio de sesión exitoso.");

            return ResponseEntity.ok(response);

        } catch (BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    buildErrorResponse("Usuario o contraseña incorrectos.")
            );
        }
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> register(@RequestBody RegisterRequestDTO registerDTO) {

        if (usuariosRepo.existsByLogin(registerDTO.getLogin())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                    buildErrorResponse("El login ya esta registrado. BURRO")
            );
        }

        Personas persona = personasRepo.findById(registerDTO.getCodper()).orElse(null);
        if (persona == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                    buildErrorResponse("Error: La persona con código " + registerDTO.getCodper() + " no existe.")
            );
        }

        Usuarios nuevoUsuario = new Usuarios();
        nuevoUsuario.setLogin(registerDTO.getLogin());
        nuevoUsuario.setPasswd(passwordEncoder.encode(registerDTO.getPasswd()));
        nuevoUsuario.setEstado(registerDTO.getEstado() != null ? registerDTO.getEstado() : 1);
        nuevoUsuario.setPersonas(persona);

        usuariosRepo.save(nuevoUsuario);

        String token = jwtUtils.generateToken(nuevoUsuario.getLogin());
        AuthResponseDTO response = construirAuthResponse(nuevoUsuario.getLogin(), token, "Usuario registrado con éxito.");

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    private AuthResponseDTO construirAuthResponse(String login, String token, String mensaje) {
        Usuarios usuario = usuariosRepo.findByLogin(login).orElse(null);

        String cedulaPersona = "";
        String nombreCompleto = "";
        List<String> listaTelefonos = null;

        if (usuario != null && usuario.getPersonas() != null) {
            Personas persona = usuario.getPersonas();

            String apellidoPaterno = persona.getAp() != null ? persona.getAp() : "";
            String apellidoMaterno = persona.getAm() != null ? persona.getAm() : "";
            nombreCompleto = (persona.getNombre() + " " + apellidoPaterno + " " + apellidoMaterno).trim();

            if (persona.getTelefonos() != null) {
                listaTelefonos = persona.getTelefonos().stream()
                        .map(t -> t.getId().getNumero())
                        .toList();
            }

            Datos datos = datosRepo.findByPersonasCodper(persona.getCodper()).orElse(null);
            if (datos != null && datos.getCi() != null) {
                cedulaPersona = String.valueOf(datos.getCi());
            }
        }

        List<String> listaRoles = rolUsuRepo.findNombresRolesByLogin(login);

        List<String> listaMenus = menusRepo.findMenusByRolesNames(listaRoles)
                .stream()
                .map(menu -> menu.getNombre())
                .toList();

        String fechaFormateada = LocalDate.now().format(DateTimeFormatter.ofPattern("dd-MM-yyyy"));

        return AuthResponseDTO.builder()
                .username(login)
                .message(mensaje)
                .jwt(token)
                .status(true)
                .fecha(fechaFormateada)
                .cedula(cedulaPersona)
                .user(nombreCompleto)
                .roles(listaRoles)
                .menus(listaMenus)
                .telefonos(listaTelefonos)
                .build();
    }

    private AuthResponseDTO buildErrorResponse(String mensaje) {
        return AuthResponseDTO.builder()
                .message(mensaje)
                .status(false)
                .build();
    }
}