package com.sleettv.guardhost;

import java.nio.ByteBuffer;
import java.security.AlgorithmParameters;
import java.security.InvalidAlgorithmParameterException;
import java.security.InvalidKeyException;
import java.security.Key;
import java.security.NoSuchAlgorithmException;
import java.security.NoSuchProviderException;
import java.security.Provider;
import java.security.SecureRandom;
import java.security.Security;
import java.security.spec.AlgorithmParameterSpec;
import javax.crypto.BadPaddingException;
import javax.crypto.Cipher;
import javax.crypto.CipherSpi;
import javax.crypto.IllegalBlockSizeException;
import javax.crypto.NoSuchPaddingException;
import javax.crypto.ShortBufferException;

/**
 * Android compatibility shim for JCE cipher names that exist on Android but not
 * in the desktop JDK backing the Guard Runtime.
 *
 * <p>Android exposes {@code AES/CBC/PKCS7Padding} (and ECB / CTR / DESede / DES
 * variants), which several TVBox spiders rely on (e.g. {@code Appgz} / 瓜子).
 * Desktop SunJCE only knows {@code PKCS5Padding}. For block ciphers the two
 * paddings are identical (both pad to the cipher block size: 16 bytes for AES),
 * so each {@code PKCS7Padding} name is delegated to the matching SunJCE
 * {@code PKCS5Padding} cipher.
 *
 * <p>JCE only accepts cipher providers whose jar is signed, so instead of
 * registering a new provider these aliases are registered on the JDK's own
 * (already trusted) {@code SunJCE} provider. The Host JVM must be started with
 * {@code -Xbootclasspath/a:<guard-host.jar>} so that SunJCE's provider loader
 * (the bootstrap loader) can resolve the nested Spi classes below.
 */
public final class Pkcs7CompatProvider {
    public static final String NAME = "SleetAndroidCrypto";

    private Pkcs7CompatProvider() {
    }

    /** Register PKCS7 padding aliases on SunJCE (idempotent, failures are ignored). */
    @SuppressWarnings("deprecation")
    public static void install() {
        try {
            Provider jce = Security.getProvider("SunJCE");
            if (jce == null) return;
            String[][] aliases = {
                    {"Cipher.AES/CBC/PKCS7Padding", AesSpi.class.getName()},
                    {"Cipher.AES/ECB/PKCS7Padding", AesSpi.class.getName()},
                    {"Cipher.AES/CTR/PKCS7Padding", AesSpi.class.getName()},
                    {"Cipher.AES/GCM/PKCS7Padding", AesSpi.class.getName()},
                    {"Cipher.DESede/CBC/PKCS7Padding", DesedeSpi.class.getName()},
                    {"Cipher.DESede/ECB/PKCS7Padding", DesedeSpi.class.getName()},
                    {"Cipher.DES/CBC/PKCS7Padding", DesSpi.class.getName()},
                    {"Cipher.DES/ECB/PKCS7Padding", DesSpi.class.getName()},
            };
            for (String[] a : aliases) {
                if (jce.getService("Cipher", a[0].substring("Cipher.".length())) == null) {
                    jce.put(a[0], a[1]);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    /** Shared CipherSpi that forwards every call to a SunJCE cipher. */
    public abstract static class BaseSpi extends CipherSpi {
        private String mode = "CBC";
        private String padding = "PKCS5Padding";
        private Cipher delegate;

        protected abstract String algorithm();

        private Cipher delegate() throws NoSuchAlgorithmException {
            if (delegate == null) {
                String pad = "PKCS7Padding".equalsIgnoreCase(padding) ? "PKCS5Padding" : padding;
                String transformation = algorithm() + "/" + mode + "/" + pad;
                try {
                    delegate = Cipher.getInstance(transformation, "SunJCE");
                } catch (NoSuchPaddingException | NoSuchProviderException e) {
                    throw new NoSuchAlgorithmException(transformation, e);
                }
            }
            return delegate;
        }

        // --- configuration ----------------------------------------------

        @Override
        protected void engineSetMode(String mode) throws NoSuchAlgorithmException {
            if (mode == null || mode.isEmpty()) throw new NoSuchAlgorithmException("empty mode");
            this.mode = mode;
            this.delegate = null;
        }

        @Override
        protected void engineSetPadding(String padding) throws NoSuchPaddingException {
            if (padding == null || padding.isEmpty()) throw new NoSuchPaddingException("empty padding");
            this.padding = padding;
            this.delegate = null;
        }

        // --- metadata ---------------------------------------------------

        @Override
        protected int engineGetBlockSize() {
            try {
                return delegate().getBlockSize();
            } catch (NoSuchAlgorithmException e) {
                return 0;
            }
        }

        @Override
        protected int engineGetOutputSize(int inputLen) {
            try {
                return delegate().getOutputSize(inputLen);
            } catch (NoSuchAlgorithmException e) {
                return inputLen;
            }
        }

        @Override
        protected byte[] engineGetIV() {
            try {
                return delegate().getIV();
            } catch (NoSuchAlgorithmException e) {
                return null;
            }
        }

        @Override
        protected AlgorithmParameters engineGetParameters() {
            try {
                return delegate().getParameters();
            } catch (NoSuchAlgorithmException e) {
                return null;
            }
        }

        // --- init -------------------------------------------------------

        @Override
        protected void engineInit(int opmode, Key key, SecureRandom random) throws InvalidKeyException {
            try {
                delegate().init(opmode, key, random);
            } catch (NoSuchAlgorithmException e) {
                throw new InvalidKeyException(e.getMessage());
            }
        }

        @Override
        protected void engineInit(int opmode, Key key, AlgorithmParameterSpec params, SecureRandom random)
                throws InvalidKeyException, InvalidAlgorithmParameterException {
            try {
                delegate().init(opmode, key, params, random);
            } catch (NoSuchAlgorithmException e) {
                throw new InvalidKeyException(e.getMessage());
            }
        }

        @Override
        protected void engineInit(int opmode, Key key, AlgorithmParameters params, SecureRandom random)
                throws InvalidKeyException, InvalidAlgorithmParameterException {
            try {
                delegate().init(opmode, key, params, random);
            } catch (NoSuchAlgorithmException e) {
                throw new InvalidKeyException(e.getMessage());
            }
        }

        // --- update -----------------------------------------------------

        @Override
        protected byte[] engineUpdate(byte[] input, int inputOffset, int inputLen) {
            try {
                return delegate().update(input, inputOffset, inputLen);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        protected int engineUpdate(byte[] input, int inputOffset, int inputLen, byte[] output, int outputOffset)
                throws ShortBufferException {
            try {
                return delegate().update(input, inputOffset, inputLen, output, outputOffset);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        protected int engineUpdate(ByteBuffer input, ByteBuffer output) throws ShortBufferException {
            try {
                return delegate().update(input, output);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }

        // --- doFinal ----------------------------------------------------

        @Override
        protected byte[] engineDoFinal(byte[] input, int inputOffset, int inputLen)
                throws IllegalBlockSizeException, BadPaddingException {
            try {
                return delegate().doFinal(input, inputOffset, inputLen);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        protected int engineDoFinal(byte[] input, int inputOffset, int inputLen, byte[] output, int outputOffset)
                throws ShortBufferException, IllegalBlockSizeException, BadPaddingException {
            try {
                return delegate().doFinal(input, inputOffset, inputLen, output, outputOffset);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        protected int engineDoFinal(ByteBuffer input, ByteBuffer output)
                throws ShortBufferException, IllegalBlockSizeException, BadPaddingException {
            try {
                return delegate().doFinal(input, output);
            } catch (NoSuchAlgorithmException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    public static final class AesSpi extends BaseSpi {
        @Override
        protected String algorithm() {
            return "AES";
        }
    }

    public static final class DesedeSpi extends BaseSpi {
        @Override
        protected String algorithm() {
            return "DESede";
        }
    }

    public static final class DesSpi extends BaseSpi {
        @Override
        protected String algorithm() {
            return "DES";
        }
    }
}
