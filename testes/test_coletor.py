import datetime as dt
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'coletor'))
import coletar  # noqa: E402


def p(com, valor, fonte, pgto=None):
    return {'dataCom': com, 'valor': valor, 'fonte': fonte, 'dataPgto': pgto}


class Proventos(unittest.TestCase):
    def test_fonte_oficial_ganha_do_yahoo(self):
        r = coletar.mesclar_proventos([p('2026-05-29', 1.0, 'B3', '2026-06-10')], [p('2026-05-29', 1.0, 'brapi')], [p('2026-05-29', 1.02, 'Yahoo'), p('2026-01-30', 1.0, 'Yahoo')])
        self.assertEqual([(x['dataCom'], x['fonte']) for x in r], [('2026-01-30', 'Yahoo'), ('2026-05-29', 'B3')])

    def test_parcelas_iguais_ficam_separadas(self):
        r = coletar.mesclar_proventos([p('2026-05-29', 0.5, 'B3', '2026-08-20'), p('2026-05-29', 0.5, 'B3', '2026-09-21')])
        self.assertEqual(len(r), 2)

    def test_data_de_pagamento_vem_da_outra_fonte(self):
        r = coletar.mesclar_proventos([p('2026-05-29', 0.5, 'B3')], [p('2026-05-29', 0.5, 'brapi', '2026-08-20')])
        self.assertEqual([x['dataPgto'] for x in r], ['2026-08-20'])

    def test_leitura_da_b3(self):
        com = (coletar.HOJE - dt.timedelta(days=20)).strftime('%d/%m/%Y')
        dados = [{'cashDividends': [
            {'assetIssued': 'BRTESTACNPR1', 'paymentDate': '31/12/9999', 'rate': '0,12345678900', 'label': 'JRS CAP PROPRIO', 'lastDatePrior': com},
            {'assetIssued': 'BRTESTACNOR1', 'paymentDate': com, 'rate': '1.000,5', 'label': 'DIVIDENDO', 'lastDatePrior': com}]}]
        with mock.patch.object(coletar, 'http_json', return_value=dados):
            pn, on = coletar.b3_proventos('TEST4'), coletar.b3_proventos('TEST3')
        self.assertEqual([(x['valor'], x['tipo'], x['dataPgto']) for x in pn], [(0.123457, 'JCP', None)])
        self.assertEqual([(x['valor'], x['tipo']) for x in on], [(1000.5, 'Dividendo')])


class Noticias(unittest.TestCase):
    def test_so_manchetes_sobre_o_ativo(self):
        t = coletar.termos('VALE3')
        self.assertTrue(coletar.relevante('Vale (VALE3) anuncia dividendos', t))
        self.assertTrue(coletar.relevante('Minério derruba ações da Vale', t))
        self.assertFalse(coletar.relevante('Saiba se vale a pena viajar no Natal', t))
        self.assertFalse(coletar.relevante('Equivalente em reais', t))

    def test_nome_vem_do_cadastro(self):
        self.assertIn('Exemplo Renda', coletar.termos('EXMP11', 'Fundo de Investimento Imobiliário Exemplo Renda FII'))


class Historico(unittest.TestCase):
    def test_indices_mantem_o_que_ja_tinha_se_a_fonte_falhar(self):
        def falso(url, **k):
            if 'BVSP' in url:
                raise OSError('fora do ar')
            return [{'data': '23/12/2026', 'valor': '0,050788'}]
        with mock.patch.object(coletar, 'http_json', falso):
            r = coletar.indices({'ibov': [['2026-12-22', 1]]})
        self.assertEqual(r, {'ibov': [['2026-12-22', 1]], 'cdi': [['2026-12-23', 0.050788]]})

    def test_um_ponto_por_semana(self):
        dias = [(dt.date(2026, 12, 14) + dt.timedelta(days=i), 10 + i) for i in range(12)]
        self.assertEqual([x[0] for x in coletar.semanal(dias)], ['2026-12-20', '2026-12-25'])


if __name__ == '__main__':
    unittest.main()
