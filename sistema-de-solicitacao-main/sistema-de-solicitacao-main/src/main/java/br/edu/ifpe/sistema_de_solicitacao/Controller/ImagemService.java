package br.edu.ifpe.sistema_de_solicitacao.Controller;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ImagemService {

    private static final Set<String> EXTENSOES_PERMITIDAS =
        Set.of(".jpg", ".jpeg", ".png", ".webp");

    @Value("${upload.dir:uploads}")
    private String diretorioUpload;

    public String salvarImagem(MultipartFile arquivo) throws IOException {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new IllegalArgumentException("Arquivo de imagem está vazio.");
        }

        String contentType = arquivo.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("O arquivo enviado não é uma imagem.");
        }

        String original = arquivo.getOriginalFilename();
        String extensao = null;
        if (original != null && original.contains(".")) {
            extensao = original.substring(original.lastIndexOf(".")).toLowerCase();
            if (".jfif".equals(extensao)) {
                extensao = ".jpg";
            }
        }

        if (extensao == null || !EXTENSOES_PERMITIDAS.contains(extensao)) {
            if ("image/png".equalsIgnoreCase(contentType)) {
                extensao = ".png";
            } else if ("image/webp".equalsIgnoreCase(contentType)) {
                extensao = ".webp";
            } else if ("image/jpeg".equalsIgnoreCase(contentType)
                    || "image/jpg".equalsIgnoreCase(contentType)) {
                extensao = ".jpg";
            } else {
                throw new IllegalArgumentException(
                    "Formato não permitido: " + (extensao != null ? extensao : contentType)
                );
            }
        }

        Path pasta = Paths.get(diretorioUpload).toAbsolutePath().normalize();
        Files.createDirectories(pasta);

        String nomeUnico = UUID.randomUUID() + extensao;
        try (InputStream in = arquivo.getInputStream()) {
            Files.copy(in, pasta.resolve(nomeUnico), StandardCopyOption.REPLACE_EXISTING);
        }
        return nomeUnico;
    }
}