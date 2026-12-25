/* Transicao: quem ainda tiver sw.js registrado passa a usar o UNICO
   service worker (firebase-messaging-sw.js). O app desregistra sw.js e
   registra somente o do Firebase, para nao quebrar o push. */
importScripts('firebase-messaging-sw.js?v=20261225-1');
