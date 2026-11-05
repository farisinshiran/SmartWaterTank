const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');

// Memuat variabel dari file .env (tidak di-commit) agar API key tidak
// perlu ditulis langsung di dalam source code.
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

/**
 * Menghasilkan `dist/firebase-config.js` yang memuat konfigurasi Firebase
 * untuk service worker. File ini dibuat saat build sehingga tidak ada
 * API key yang hardcoded di dalam repository.
 */
class FirebaseConfigPlugin {
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('FirebaseConfigPlugin', (compilation) => {
      compilation.hooks.processAssets.tap(
        {
          name: 'FirebaseConfigPlugin',
          stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL,
        },
        () => {
          const config = {
            apiKey: process.env.FIREBASE_API_KEY,
            authDomain: process.env.FIREBASE_AUTH_DOMAIN ?? 'smart-water-tank-e49d6.firebaseapp.com',
            databaseURL:
              process.env.FIREBASE_DATABASE_URL ??
              'https://smart-water-tank-e49d6-default-rtdb.asia-southeast1.firebasedatabase.app',
            projectId: process.env.FIREBASE_PROJECT_ID ?? 'smart-water-tank-e49d6',
            messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID ?? '1093326028578',
            appId: process.env.FIREBASE_APP_ID ?? '1:1093326028578:web:3e14241e31690859662f7b',
          };

          if (!config.apiKey) {
            throw new Error(
              '[firebase-config] FIREBASE_API_KEY belum di-set. ' +
                'Salin .env.example menjadi .env lalu isi nilainya.',
            );
          }

          const contents =
            '// Generated saat build. Jangan edit manual.\n' +
            `self.__FIREBASE_CONFIG__ = ${JSON.stringify(config, null, 2)};\n`;

          compilation.emitAsset('firebase-config.js', new webpack.sources.RawSource(contents));
        },
      );
    });
  }
}

module.exports = {
  // 1. Memaksa output berjalan murni pada standar web browser
  target: 'web',

  entry: path.resolve(__dirname, 'index.web.js'),

  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.web.js',
    clean: true,
    chunkFormat: 'array-push',
  },

  module: {
    rules: [
      {
        test: /\.(js|jsx|ts|tsx)$/,
        // 2. ISOLASI KETAT: Babel HANYA memproses file Anda dan library mobile native yang dibutuhkan.
        // File internal webpack-dev-server otomatis diabaikan agar tidak salah dicompile menjadi CommonJS.
        include: [
          path.resolve(__dirname, 'index.web.js'),
          path.resolve(__dirname, 'App.tsx'), // Sesuaikan jika Anda menggunakan App.js
          path.resolve(__dirname, 'src'),     // Jika Anda memiliki folder src nantinya
          /node_modules\/react-native/,
          /node_modules\/@react-native/,
          /node_modules\/react-native-safe-area-context/
        ],
        use: {
          loader: 'babel-loader',
          options: {
            envName: 'web',
          },
        },
      },
      {
        test: /\.(png|jpe?g|gif|svg)$/i,
        type: 'asset/resource',
      },
    ],
  },

  resolve: {
    fullySpecified: false,

    // Prioritas file ekstensi khusus web
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js'],

    alias: {
      'react-native$': 'react-native-web',
    },
  },

  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'public/firebase-messaging-sw.js'),
          to: 'firebase-messaging-sw.js',
        },
      ],
    }),
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, 'public/index.html'),
    }),

    // Menyuntikkan variabel pembangunan global native
    new webpack.DefinePlugin({
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
      'process.env.FIREBASE_API_KEY': JSON.stringify(process.env.FIREBASE_API_KEY ?? ''),
      'process.env.FIREBASE_AUTH_DOMAIN': JSON.stringify(
        process.env.FIREBASE_AUTH_DOMAIN ?? 'smart-water-tank-e49d6.firebaseapp.com',
      ),
      'process.env.FIREBASE_DATABASE_URL': JSON.stringify(
        process.env.FIREBASE_DATABASE_URL ??
          'https://smart-water-tank-e49d6-default-rtdb.asia-southeast1.firebasedatabase.app',
      ),
      'process.env.FIREBASE_PROJECT_ID': JSON.stringify(
        process.env.FIREBASE_PROJECT_ID ?? 'smart-water-tank-e49d6',
      ),
      'process.env.FIREBASE_MESSAGING_SENDER_ID': JSON.stringify(
        process.env.FIREBASE_MESSAGING_SENDER_ID ?? '1093326028578',
      ),
      'process.env.FIREBASE_APP_ID': JSON.stringify(
        process.env.FIREBASE_APP_ID ?? '1:1093326028578:web:3e14241e31690859662f7b',
      ),
      'process.env.FIREBASE_VAPID_KEY': JSON.stringify(process.env.FIREBASE_VAPID_KEY ?? ''),
    }),

    new FirebaseConfigPlugin(),
  ],

  devServer: {
    port: 8085, // Menggunakan port 8085 agar terhindar dari bentrok EADDRINUSE port lama
    historyApiFallback: true,
    hot: true,
    webSocketServer: 'ws',
  },
};
