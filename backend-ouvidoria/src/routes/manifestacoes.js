const router = require('express').Router();
const ctrl = require('../controllers/manifestacoesController');
const { authMiddleware } = require('../middleware/auth');

router.get('/protocolo/:id', ctrl.buscarPorProtocolo);

router.use(authMiddleware);

router.post('/',    ctrl.criar);
router.get('/',     ctrl.listar);
router.get('/:id',  ctrl.buscarPorId);
router.put('/:id',  ctrl.atualizar);
router.delete('/:id', ctrl.deletar);

module.exports = router;
