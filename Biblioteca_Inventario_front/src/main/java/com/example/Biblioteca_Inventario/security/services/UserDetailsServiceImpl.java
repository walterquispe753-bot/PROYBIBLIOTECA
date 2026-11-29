package com.example.Biblioteca_Inventario.security.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.example.Biblioteca_Inventario.repository.UsuariosRepo;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    @Autowired
    private UsuariosRepo usuariosRepo;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return usuariosRepo.findByLogin(username)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado con el login: " + username));
    }
}