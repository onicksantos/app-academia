package br.pessoal.academia;

import static org.junit.Assert.*;

import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** Simula o site e o celular: cada `open()` é uma abertura do app. */
public class UpdateStoreTest {

    @Rule
    public final TemporaryFolder tmp = new TemporaryFolder();

    private final Map<String, String> apk = new LinkedHashMap<>();
    private final Map<String, String> site = Collections.synchronizedMap(new LinkedHashMap<>());
    private final List<String> requests = Collections.synchronizedList(new ArrayList<>());
    private int nativeBuild = 9;
    private HttpServer server;
    private String url;

    @Before
    public void setUp() throws Exception {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/app/", ex -> {
            String path = ex.getRequestURI().getPath().substring(5);
            requests.add(path);
            String body = site.get(path);
            byte[] b = (body == null ? "404" : body).getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(body == null ? 404 : 200, b.length);
            ex.getResponseBody().write(b);
            ex.close();
        });
        server.start();
        url = "http://127.0.0.1:" + server.getAddress().getPort() + "/app/";
        publish(apk, 9, 9, "1.8", "tela 1.8");
    }

    @After
    public void tearDown() {
        server.stop(0);
    }

    private static void publish(Map<String, String> where, int build, int minNative, String version, String js) throws Exception {
        where.put("index.html", "<html>");
        where.put("js/app.js", js);
        where.put("videos/supino.mp4", "video");
        StringBuilder m = new StringBuilder("build " + build + "\nminNative " + minNative + "\nversion " + version + "\n");
        for (Map.Entry<String, String> f : where.entrySet()) {
            if (f.getKey().equals("update.txt")) continue;
            byte[] b = f.getValue().getBytes(StandardCharsets.UTF_8);
            m.append("file ").append(UpdateStore.hex(MessageDigest.getInstance("SHA-256").digest(b))).append(" ").append(b.length).append(" ").append(f.getKey()).append("\n");
        }
        where.put("update.txt", m.toString());
    }

    private UpdateStore open() throws IOException {
        UpdateStore s = new UpdateStore(new File(tmp.getRoot(), "updates"), path -> {
            if (!apk.containsKey(path)) throw new FileNotFoundException(path);
            return new ByteArrayInputStream(apk.get(path).getBytes(StandardCharsets.UTF_8));
        }, nativeBuild);
        s.start();
        return s;
    }

    private static String serve(UpdateStore s, String path) throws IOException {
        return new String(Files.readAllBytes(s.resolve(path).toPath()), StandardCharsets.UTF_8);
    }

    @Test
    public void baixaSoOQueMudouEEntraNaProximaAbertura() throws Exception {
        publish(site, 10, 9, "1.9", "tela 1.9");
        site.put("videos/novo.mp4", "video novo");
        publish(site, 10, 9, "1.9", "tela 1.9");
        UpdateStore s = open();
        assertEquals("1.8", s.current().version);
        UpdateStore.Result r = s.check(url);
        assertEquals(UpdateStore.State.READY, r.state);
        assertEquals("1.9", r.version);
        assertEquals("1.9", s.pendingVersion());
        assertEquals("[update.txt, js/app.js, videos/novo.mp4]", requests.toString());
        assertEquals("a versão aberta não muda no meio do uso", "1.8", s.current().version);

        s = open();
        assertEquals("1.9", s.current().version);
        assertEquals("tela 1.9", serve(s, "/js/app.js"));
        assertEquals("video novo", serve(s, "/videos/novo.mp4"));
        assertEquals("o que não mudou vem do APK", "video", serve(s, "/videos/supino.mp4"));
        assertEquals("<html>", serve(s, "/index.html"));
        assertFalse(s.resolve("/nao/existe.js").exists());
        assertFalse(s.resolve("/../active").exists());
        s.confirm();
        assertEquals("continua nas próximas", "1.9", open().current().version);
        assertEquals(UpdateStore.State.CURRENT, open().check(url).state);
    }

    @Test
    public void semNovidadeNaoBaixaNada() throws Exception {
        publish(site, 9, 9, "1.8", "tela 1.8");
        UpdateStore s = open();
        assertEquals(UpdateStore.State.CURRENT, s.check(url).state);
        assertEquals("[update.txt]", requests.toString());
        assertFalse(s.start());
    }

    @Test
    public void arquivoTrocadoOuFaltandoNaoEntra() throws Exception {
        publish(site, 10, 9, "1.9", "tela 1.9");
        site.put("js/app.js", "tela X.X");
        UpdateStore s = open();
        assertThrows(IOException.class, () -> s.check(url));
        site.remove("js/app.js");
        assertThrows(IOException.class, () -> s.check(url));
        assertNull(s.pendingVersion());
        assertEquals("1.8", open().current().version);
        site.put("js/app.js", "tela 1.9");
        assertEquals("tenta de novo depois", UpdateStore.State.READY, open().check(url).state);
    }

    @Test
    public void versaoQueNaoAbreVoltaSozinhaENaoRetorna() throws Exception {
        publish(site, 10, 9, "1.9", "tela 1.9");
        open().check(url);
        open().confirm();
        publish(site, 11, 9, "2.0", "quebrada");
        open().check(url);
        assertEquals("2.0", open().current().version); // 1ª abertura, sem confirmar
        assertEquals("2.0", open().current().version); // 2ª
        UpdateStore s = open();
        assertEquals("volta para a última que funcionava", "1.9", s.current().version);
        assertEquals("tela 1.9", serve(s, "/js/app.js"));
        assertFalse(s.onTrial());
        assertEquals("não baixa de novo a quebrada", UpdateStore.State.CURRENT, s.check(url).state);
        publish(site, 12, 9, "2.1", "consertada");
        assertEquals(UpdateStore.State.READY, s.check(url).state);
        assertEquals("consertada", serve(open(), "/js/app.js"));
    }

    @Test
    public void voltaNaHoraQuandoOTempoAcaba() throws Exception {
        publish(site, 10, 9, "1.9", "quebrada");
        open().check(url);
        UpdateStore s = open();
        assertTrue(s.onTrial());
        s.rollback();
        s = open();
        assertEquals("sem anterior, volta para o APK", "1.8", s.current().version);
        assertFalse(s.start());
    }

    @Test
    public void versaoQuePrecisaDeApkSoAvisa() throws Exception {
        publish(site, 12, 12, "2.0", "tela 2.0");
        UpdateStore s = open();
        UpdateStore.Result r = s.check(url);
        assertEquals(UpdateStore.State.NEEDS_APK, r.state);
        assertEquals("2.0", r.version);
        assertEquals("[update.txt]", requests.toString());
    }

    @Test
    public void apkNovoValeMaisQueVersaoBaixadaAntiga() throws Exception {
        publish(site, 10, 9, "1.9", "tela 1.9");
        open().check(url);
        open().confirm();
        publish(apk, 12, 12, "2.0", "tela 2.0");
        nativeBuild = 12;
        UpdateStore s = open();
        assertEquals("2.0", s.current().version);
        assertFalse(s.start());
        assertEquals("limpa o que sobrou", 0, new File(tmp.getRoot(), "updates/blobs").list().length);
    }

    @Test
    public void arquivoPerdidoNoCelularVoltaParaOApk() throws Exception {
        publish(site, 10, 9, "1.9", "tela 1.9");
        open().check(url);
        UpdateStore s = open();
        s.confirm();
        assertTrue(s.resolve("/js/app.js").delete());
        assertEquals("1.8", open().current().version);
        assertEquals("e baixa outra vez", UpdateStore.State.READY, open().check(url).state);
    }

    @Test
    public void manifestoEstranhoERecusado() {
        String ok = "build 10\nminNative 9\nversion 1.9\n";
        String hash = new String(new char[64]).replace('\0', 'a');
        for (String bad : new String[] { "", "<html>404</html>", ok, ok + "file " + hash + " 1 ../x\nfile " + hash + " 1 index.html", ok + "file zz 1 index.html", ok + "file " + hash + " x index.html" }) {
            assertThrows(bad, IOException.class, () -> UpdateStore.Manifest.parse(bad));
        }
    }
}
