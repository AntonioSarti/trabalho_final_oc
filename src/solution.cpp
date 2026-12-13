#include "solution.hpp"

#include <utility>

Solution::Solution(const Instance& inst)
    : inst_(&inst),
      in_(inst.n, 0),
      inside_(inst.n, 0),
      members_(inst.n),
      frontier_(inst.n),
      seen_(inst.n, 0) {
    queue_.reserve(inst.n);
    add(inst.p);
}

int64 Solution::waterAfter(int out, int in) const {
    // Dois maiores f entre os três maiores de C (sem `out`) e o setor `in`.
    int64 f1 = 0, f2 = 0;  // f >= 0, então 0 faz o papel de "ausente"
    auto consider = [&](int x) {
        if (x < 0 || x == out) return;
        int64 v = inst_->f[x];
        if (v > f1) { f2 = f1; f1 = v; }
        else if (v > f2) f2 = v;
    };
    for (int x : top_) consider(x);
    consider(in);

    int64 sumA = A_;
    if (out >= 0) sumA -= inst_->a[out];
    if (in >= 0) sumA += inst_->a[in];
    return sumA + f1 + f2;
}

bool Solution::connectedAfter(int out, int in) {
    // Um setor está no novo conjunto se está em C e não é `out`, ou se é `in`.
    auto inNewSet = [&](int u) { return u == in || (in_[u] && u != out); };
    const int target = size() - (out >= 0 ? 1 : 0) + (in >= 0 ? 1 : 0);

    ++stamp_;  // marca nova: dispensa limpar seen_ a cada chamada
    queue_.clear();
    queue_.push_back(inst_->p);
    seen_[inst_->p] = stamp_;
    for (std::size_t head = 0; head < queue_.size(); ++head) {
        int u = queue_[head];
        for (int w : inst_->adj[u]) {
            if (seen_[w] != stamp_ && inNewSet(w)) {
                seen_[w] = stamp_;
                queue_.push_back(w);
            }
        }
    }
    return static_cast<int>(queue_.size()) == target;
}

void Solution::add(int v) {
    in_[v] = 1;
    members_.insert(v);
    frontier_.erase(v);
    for (int w : inst_->adj[v])
        if (++inside_[w] == 1 && !in_[w]) frontier_.insert(w);  // w ganhou o 1º vizinho em C
    E_ += inst_->e[v];
    A_ += inst_->a[v];

    insertTop(v);
}

void Solution::remove(int u) {
    in_[u] = 0;
    members_.erase(u);
    for (int w : inst_->adj[u])
        if (--inside_[w] == 0 && !in_[w]) frontier_.erase(w);  // w perdeu o último vizinho em C
    if (inside_[u] > 0) frontier_.insert(u);
    E_ -= inst_->e[u];
    A_ -= inst_->a[u];
    if (u == top_[0] || u == top_[1] || u == top_[2]) rebuildTop();
}

// Coloca x entre os três maiores f, se for o caso (top_ fica em ordem decrescente).
void Solution::insertTop(int x) {
    for (int k = 0; k < 3; ++k) {
        if (top_[k] < 0) { top_[k] = x; return; }
        if (inst_->f[x] > inst_->f[top_[k]]) std::swap(x, top_[k]);
    }
}

// Chamado quando sai um dos três maiores: recalcula percorrendo C.
void Solution::rebuildTop() {
    top_ = {{-1, -1, -1}};
    for (int x : members_.items()) insertTop(x);
}
