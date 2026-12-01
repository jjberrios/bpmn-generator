import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFunctionalReadability } from '../../tools/validation/validate-bpmn.mjs';

test('checkFunctionalReadability advierte repeticiones, tamaño y nombres con código', () => {
  const issues = [];
  const add = (severity, code, id) => issues.push({ severity, code, id });
  const activities = Array.from({ length: 27 }, (_, i) => ({ id: `A${i}`, name: `${i + 1}. Paso ${i}` }));
  activities[1].name = '2. Paso 0';
  const flows = activities.slice(1).map((a, i) => ({ id: `F${i}`, from: activities[i].id, to: a.id }));
  const decisions = [{ id: 'D1', name: '¿req == null?' }];
  checkFunctionalReadability({ activities, decisions, flows }, add);
  const codes = issues.map((i) => i.code);
  assert.ok(codes.includes('ACTIVIDADES_REPETIDAS_CONSECUTIVAS'));
  assert.ok(codes.includes('DIAGRAMA_EXTENSO'));
  assert.ok(codes.includes('NOMBRE_CON_CODIGO'));
  assert.ok(issues.every((i) => i.severity === 'ADVERTENCIA'));
});

test('checkFunctionalReadability no advierte una vista general correcta', () => {
  const issues = [];
  checkFunctionalReadability({
    activities: [{ id: 'A1', name: '1. Validar campos obligatorios' }, { id: 'A2', name: '2. Obtener token de acceso' }],
    decisions: [{ id: 'D1', name: '¿Datos obligatorios completos?' }],
    flows: [{ id: 'F1', from: 'A1', to: 'D1' }, { id: 'F2', from: 'D1', to: 'A2' }],
  }, (...a) => issues.push(a));
  assert.equal(issues.length, 0);
});
