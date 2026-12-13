#pragma once

#include <array>
#include <vector>

#include "instance.hpp"

// Lista de inteiros em [0, n) que permite inserir, remover e sortear um
// elemento em tempo constante. pos[x] é a posição de x na lista (-1 se x
// não está nela); para remover x, o último elemento ocupa o lugar dele.
class IndexedSet {
public:
    explicit IndexedSet(int n = 0) : pos_(n, -1) {}

    void insert(int x) {
        if (pos_[x] >= 0) return;
        pos_[x] = static_cast<int>(items_.size());
        items_.push_back(x);
    }
    void erase(int x) {
        int i = pos_[x];
        if (i < 0) return;
        int last = items_.back();
        items_[i] = last;
        pos_[last] = i;
        items_.pop_back();
        pos_[x] = -1;
    }
    int size() const { return static_cast<int>(items_.size()); }
    int operator[](int i) const { return items_[i]; }
    const std::vector<int>& items() const { return items_; }

private:
    std::vector<int> items_;
    std::vector<int> pos_;
};

// Solução C ⊆ S do JIFC. Além de C, guarda:
//   - E(C) e A(C): somas de e e de a dos setores cultivados;
//   - os três maiores f em C, para calcular W(C) = A(C) + (dois maiores f)
//     sem percorrer C (três para saber os dois maiores depois de uma remoção);
//   - a fronteira N(C): setores fora de C com algum vizinho em C. São os
//     únicos candidatos a entrar, pois um setor sem vizinho em C ficaria
//     desconectado.
class Solution {
public:
    explicit Solution(const Instance& inst);  // começa com C = {p}

    const Instance& instance() const { return *inst_; }
    bool contains(int u) const { return in_[u]; }
    int size() const { return members_.size(); }
    const IndexedSet& members() const { return members_; }
    const IndexedSet& frontier() const { return frontier_; }
    int neighborsInside(int v) const { return inside_[v]; }  // vizinhos de v em C

    int64 splendor() const { return E_; }
    int64 water() const { return waterAfter(-1, -1); }

    // W do conjunto (C \ {out}) ∪ {in}; out = -1 ou in = -1 significam
    // "nenhum setor sai" e "nenhum setor entra".
    int64 waterAfter(int out, int in) const;

    // (C \ {out}) ∪ {in} é conexo? Busca em largura a partir do Palácio.
    bool connectedAfter(int out, int in);

    void add(int v);
    void remove(int u);

private:
    void insertTop(int x);
    void rebuildTop();

    const Instance* inst_;
    std::vector<char> in_;     // in_[u] = 1 se u ∈ C
    std::vector<int> inside_;  // número de vizinhos em C
    IndexedSet members_;
    IndexedSet frontier_;
    int64 E_ = 0;
    int64 A_ = 0;
    std::array<int, 3> top_{{-1, -1, -1}};  // índices dos 3 maiores f (-1 = vazio)

    // Memória da BFS, reaproveitada entre chamadas.
    std::vector<int> seen_;    // seen_[u] == stamp_ se u já foi visitado
    std::vector<int> queue_;
    int stamp_ = 0;
};
