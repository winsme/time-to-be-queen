#!/usr/bin/env python3
"""ko/en 줄 정렬 진단 — 줄이 빠지거나 합쳐진 곳을 DP로 찾는다.
사용: python3 _i18n/align.py c25
"""
import sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
name = sys.argv[1]
ko = open('_i18n/ko/%s.txt' % name, encoding='utf-8').read().split('\n')
en = open('_i18n/en/%s.txt' % name, encoding='utf-8').read().split('\n')
if ko and ko[-1] == '': ko = ko[:-1]
if en and en[-1] == '': en = en[:-1]
n, m = len(ko), len(en)
K = 1.7  # 한국어 -> 영어 길이 배수 대략치

def cost(i, j):
    a, b = len(ko[i]), len(en[j])
    exp = max(4.0, a * K)
    c = abs(b - exp) / exp
    if a <= 2:  # 짧은 조각은 길이 신호가 약하다
        c *= 0.4
    if en[j].strip() in ('-', ''):
        c *= 0.3
    return c

INF = 1e9
D = [[INF] * (m + 1) for _ in range(n + 1)]
P = [[None] * (m + 1) for _ in range(n + 1)]
D[0][0] = 0
GAP = 0.55
for i in range(n + 1):
    for j in range(m + 1):
        d = D[i][j]
        if d == INF: continue
        if i < n and j < m:
            v = d + cost(i, j)
            if v < D[i+1][j+1]: D[i+1][j+1] = v; P[i+1][j+1] = (i, j, 'M')
        if i < n:
            v = d + GAP
            if v < D[i+1][j]: D[i+1][j] = v; P[i+1][j] = (i, j, 'D')
        if j < m:
            v = d + GAP
            if v < D[i][j+1]: D[i][j+1] = v; P[i][j+1] = (i, j, 'I')
i, j = n, m
ops = []
while i > 0 or j > 0:
    pi, pj, op = P[i][j]
    ops.append((op, pi, pj))
    i, j = pi, pj
ops.reverse()
print('ko %d  en %d' % (n, m))
for op, i, j in ops:
    if op == 'D':
        print('MISSING ko line %d: %s' % (i + 1, ko[i]))
    elif op == 'I':
        print('EXTRA en line %d: %s' % (j + 1, en[j][:60]))
    else:
        pass
print('--- pairs that look off ---')
for op, i, j in ops:
    if op == 'M':
        a, b = len(ko[i]), len(en[j])
        if a >= 6 and (b < a * 0.55 or b > a * 3.2):
            print('%d  K:[%s]  E:[%s]' % (i + 1, ko[i][:40], en[j][:70]))
