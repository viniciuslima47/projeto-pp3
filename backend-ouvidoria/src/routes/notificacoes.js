const router = require('express').Router();
const { listar, marcarLida, marcarTodasLidas } = require('../controllers/notificacoesController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/',               listar);
router.put('/ler-todas',      marcarTodasLidas);
router.put('/:id/lida',       marcarLida);

module.exports = router;
