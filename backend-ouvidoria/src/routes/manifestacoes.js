const router = require('express').Router();
const ctrl = require('../controllers/manifestacoesController');
const { authMiddleware } = require('../middleware/auth');

// Pública — consulta por protocolo (sem login)
router.get('/protocolo/:id', ctrl.buscarPorProtocolo);

// Todas as demais rotas exigem autenticação
router.use(authMiddleware);

router.post('/',    ctrl.criar);
router.get('/',     ctrl.listar);
router.get('/:id',  ctrl.buscarPorId);
router.put('/:id',  ctrl.atualizar);
router.delete('/:id', ctrl.deletar);

module.exports = router;
