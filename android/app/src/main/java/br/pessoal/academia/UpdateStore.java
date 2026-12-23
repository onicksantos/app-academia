package br.pessoal.academia;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Atualização dos arquivos do app (telas, acervo, vídeos) sem instalar APK. Não depende do Android, para ser testada fora do celular.
 *
 * Cada versão é um manifesto (update.txt) com o hash de cada arquivo. Os arquivos baixados ficam em blobs/ com o hash como nome;
 * os que não mudaram continuam vindo do APK. Uma versão nova entra "em teste" na abertura do app e só fica de vez quando a tela
 * confirma que abriu; sem confirmação, volta a anterior.
 */
final class UpdateStore {

    /** Quantas aberturas uma versão em teste pode ter sem confirmar. */
    private static final int MAX_TRIES = 2;
    private static final int MAX_MANIFEST_BYTES = 1 << 20;

    interface Assets {
        InputStream open(String path) throws IOException;
    }

    static final class Entry {

        final String hash;
        final long size;

        Entry(String hash, long size) {
            this.hash = hash;
            this.size = size;
        }
    }

    static final class Manifest {

        int build;
        int minNative;
        String version = "";
        final Map<String, Entry> files = new LinkedHashMap<>();
        String text;

        static Manifest parse(String text) throws IOException {
            Manifest m = new Manifest();
            m.text = text;
            try {
                for (String line : text.split("\n")) {
                    String[] p = line.trim().split(" ");
                    switch (p[0]) {
                        case "build":
                            m.build = Integer.parseInt(p[1]);
                            break;
                        case "minNative":
                            m.minNative = Integer.parseInt(p[1]);
                            break;
                        case "version":
                            m.version = p[1];
                            break;
                        case "file":
                            if (!p[1].matches("[0-9a-f]{64}") || !p[3].matches("[A-Za-z0-9_\\-./]+") || p[3].contains("..") || p[3].startsWith("/")) {
                                throw new IOException("Linha inválida no manifesto: " + line);
                            }
                            m.files.put(p[3], new Entry(p[1], Long.parseLong(p[2])));
                            break;
                        default:
                            break;
                    }
                }
            } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
                throw new IOException("Manifesto inválido", e);
            }
            if (m.build <= 0 || m.version.isEmpty() || !m.files.containsKey("index.html")) {
                throw new IOException("Manifesto incompleto");
            }
            return m;
        }
    }

    enum State {
        CURRENT,
        READY,
        NEEDS_APK
    }

    static final class Result {

        final State state;
        final String version;

        Result(State state, String version) {
            this.state = state;
            this.version = version;
        }
    }

    private final File dir;
    private final File blobs;
    private final Assets assets;
    private final Manifest bundled;
    private final int nativeBuild;
    private Manifest active;

    UpdateStore(File dir, Assets assets, int nativeBuild) throws IOException {
        this.dir = dir;
        this.blobs = new File(dir, "blobs");
        this.assets = assets;
        this.nativeBuild = nativeBuild;
        try (InputStream in = assets.open("update.txt")) {
            this.bundled = Manifest.parse(readText(in));
        }
        if (!blobs.isDirectory() && !blobs.mkdirs()) {
            throw new IOException("Sem espaço para atualizações em " + dir);
        }
    }

    /** Chamar na abertura do app, antes de carregar a tela. Devolve true se há uma versão baixada para usar. */
    synchronized boolean start() throws IOException {
        active = read("active");
        if (active != null && !usable(active)) {
            restorePrevious();
        }

        Manifest pending = read("pending");
        if (pending != null) {
            if (pending.build > current().build && pending.build != badBuild() && usable(pending)) {
                if (active != null && !onTrial()) {
                    write("previous", active.text);
                }
                write("trial", "0");
                write("active", pending.text);
                active = pending;
            }
            remove("pending");
        }

        if (active != null && onTrial()) {
            int tries = number("trial");
            if (tries >= MAX_TRIES) {
                rollback();
            } else {
                write("trial", String.valueOf(tries + 1));
            }
        }
        removeUnusedBlobs();
        return active != null;
    }

    /** A tela abriu: a versão em teste passa a valer. */
    synchronized void confirm() {
        remove("trial");
    }

    synchronized boolean onTrial() {
        return active != null && file("trial").exists();
    }

    /** Descarta a versão em uso, que não abriu, e nunca mais a baixa. Vale a partir do próximo start(). */
    synchronized void rollback() throws IOException {
        if (active == null) {
            return;
        }
        write("bad", String.valueOf(active.build));
        restorePrevious();
    }

    synchronized Manifest current() {
        return active != null ? active : bundled;
    }

    synchronized String pendingVersion() {
        Manifest pending = read("pending");
        return pending == null ? null : pending.version;
    }

    /**
     * Arquivo que atende o caminho pedido pela tela. Os que não mudaram desde o APK são copiados dele no primeiro uso,
     * para que tudo venha sempre do disco. Se não existir, devolve um arquivo inexistente (a tela recebe 404).
     */
    File resolve(String path) {
        String name = path.startsWith("/") ? path.substring(1) : path;
        Manifest m;
        synchronized (this) {
            m = active;
        }
        Entry entry = m == null ? null : m.files.get(name);
        if (entry == null) {
            return new File(blobs, "inexistente");
        }
        File blob = new File(blobs, entry.hash);
        if (blob.length() != entry.size && inApk(name, entry)) {
            try (InputStream in = assets.open(name)) {
                save(in, entry, name);
            } catch (IOException e) {
                return blob;
            }
        }
        return blob;
    }

    /** Procura versão nova no site e baixa só o que falta. Fica pronta para o próximo start(). */
    Result check(String baseUrl) throws IOException {
        Manifest remote;
        HttpURLConnection c = connect(baseUrl + "update.txt?t=" + System.currentTimeMillis());
        try (InputStream in = c.getInputStream()) {
            remote = Manifest.parse(readText(in));
        } finally {
            c.disconnect();
        }

        Manifest pending;
        synchronized (this) {
            pending = read("pending");
            if (pending != null && pending.build >= remote.build) {
                return new Result(State.READY, pending.version);
            }
            if (remote.build <= current().build || remote.build == badBuild()) {
                return new Result(State.CURRENT, current().version);
            }
        }
        if (remote.minNative > nativeBuild) {
            return new Result(State.NEEDS_APK, remote.version);
        }

        for (Map.Entry<String, Entry> f : remote.files.entrySet()) {
            Entry entry = f.getValue();
            if (inApk(f.getKey(), entry) || new File(blobs, entry.hash).length() == entry.size) {
                continue;
            }
            // o hash no endereço evita receber do cache do servidor a versão antiga do arquivo
            HttpURLConnection fc = connect(baseUrl + f.getKey() + "?v=" + entry.hash);
            try (InputStream in = fc.getInputStream()) {
                save(in, entry, f.getKey());
            } finally {
                fc.disconnect();
            }
        }
        synchronized (this) {
            write("pending", remote.text);
        }
        return new Result(State.READY, remote.version);
    }

    private boolean inApk(String name, Entry entry) {
        Entry b = bundled.files.get(name);
        return b != null && b.hash.equals(entry.hash);
    }

    /** Mais nova que o APK instalado, compatível com ele e com todos os arquivos no lugar. */
    private boolean usable(Manifest m) {
        if (m.build <= bundled.build || m.minNative > nativeBuild) {
            return false;
        }
        for (Map.Entry<String, Entry> f : m.files.entrySet()) {
            if (!inApk(f.getKey(), f.getValue()) && new File(blobs, f.getValue().hash).length() != f.getValue().size) {
                return false;
            }
        }
        return true;
    }

    private void restorePrevious() throws IOException {
        remove("trial");
        Manifest previous = read("previous");
        remove("previous");
        if (previous != null && previous.build != badBuild() && usable(previous)) {
            write("active", previous.text);
            active = previous;
        } else {
            remove("active");
            active = null;
        }
    }

    private void removeUnusedBlobs() {
        Set<String> used = new HashSet<>();
        for (String name : new String[] { "active", "previous" }) {
            Manifest m = read(name);
            if (m != null) {
                for (Entry e : m.files.values()) {
                    used.add(e.hash);
                }
            }
        }
        File[] all = blobs.listFiles();
        if (all != null) {
            for (File f : all) {
                if (!used.contains(f.getName())) {
                    f.delete();
                }
            }
        }
    }

    /** Grava o conteúdo só se o tamanho e o hash baterem com o manifesto. */
    private void save(InputStream in, Entry entry, String name) throws IOException {
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e);
        }
        File tmp = File.createTempFile("tmp", null, blobs);
        try {
            long total = 0;
            try (OutputStream out = new FileOutputStream(tmp)) {
                byte[] buf = new byte[16384];
                for (int n; (n = in.read(buf)) > 0;) {
                    total += n;
                    if (total > entry.size) {
                        break;
                    }
                    digest.update(buf, 0, n);
                    out.write(buf, 0, n);
                }
            }
            if (total != entry.size || !hex(digest.digest()).equals(entry.hash)) {
                throw new IOException("Arquivo não confere com o manifesto: " + name);
            }
            move(tmp, new File(blobs, entry.hash));
        } finally {
            tmp.delete();
        }
    }

    private static HttpURLConnection connect(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) {
            int code = c.getResponseCode();
            c.disconnect();
            throw new IOException("HTTP " + code + " em " + url);
        }
        return c;
    }

    private int badBuild() {
        return number("bad");
    }

    private int number(String name) {
        try (InputStream in = new FileInputStream(file(name))) {
            return Integer.parseInt(readText(in).trim());
        } catch (IOException | NumberFormatException e) {
            return 0;
        }
    }

    private Manifest read(String name) {
        try (InputStream in = new FileInputStream(file(name))) {
            return Manifest.parse(readText(in));
        } catch (IOException e) {
            return null;
        }
    }

    private void write(String name, String text) throws IOException {
        File tmp = File.createTempFile(name, null, dir);
        try {
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                out.write(text.getBytes("UTF-8"));
                out.getFD().sync();
            }
            move(tmp, file(name));
        } finally {
            tmp.delete();
        }
    }

    private static void move(File from, File to) throws IOException {
        // no Android renameTo troca o destino de uma vez; no Windows (testes) ele precisa sair antes
        if (!from.renameTo(to) && !(to.delete() && from.renameTo(to))) {
            throw new IOException("Não consegui gravar " + to);
        }
    }

    private void remove(String name) {
        file(name).delete();
    }

    private File file(String name) {
        return new File(dir, name);
    }

    private static String readText(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) > 0;) {
            out.write(buf, 0, n);
            if (out.size() > MAX_MANIFEST_BYTES) {
                throw new IOException("Manifesto grande demais");
            }
        }
        return out.toString("UTF-8");
    }

    static String hex(byte[] bytes) {
        StringBuilder s = new StringBuilder();
        for (byte b : bytes) {
            s.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        }
        return s.toString();
    }
}
