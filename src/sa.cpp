#include "sa.hpp"

#include <chrono>
#include <cmath>
#include <optional>

namespace {

enum class Op { Add, Remove, Swap };

struct Move {
    Op op;
    int u = -1;  // setor que sai (Remove/Swap)
    int v = -1;  // setor que entra (Add/Swap)
    int64 delta = 0;  // variação do esplendor
};

// Quantas vezes tentamos sortear um movimento viável do operador escolhido
// antes de desistir (a iteração então não faz nada).
constexpr int kTries = 100;

int uniformIndex(Rng& rng, int n) {
    return std::uniform_int_distribution<int>(0, n - 1)(rng);
}

double uniformReal(Rng& rng) {
    return std::uniform_real_distribution<double>(0.0, 1.0)(rng);
}

using Clock = std::chrono::steady_clock;

double secondsSince(Clock::time_point start) {
    return std::chrono::duration<double>(Clock::now() - start).count();
}

// Add: v vem da fronteira, então já tem vizinho em C e a conectividade está
// garantida; basta caber na água.
bool addFeasible(const Solution& s, int v) {
    return s.waterAfter(-1, v) <= s.instance().H;
}

// Remove: o Palácio não sai, e C \ {u} tem que continuar conexo. A água só
// diminui, pois a, f >= 0. Se u tem um único vizinho em C (é uma "folha"),
// tirá-lo não desconecta ninguém; caso contrário, testamos com uma BFS.
bool removeFeasible(Solution& s, int u) {
    if (u == s.instance().p) return false;
    if (s.neighborsInside(u) == 1) return true;
    return s.connectedAfter(u, -1);
}

// Swap: u sai de C, v (da fronteira) entra. Testa a água e depois a
// conectividade de (C \ {u}) ∪ {v} com uma BFS.
bool swapFeasible(Solution& s, int u, int v) {
    if (u == s.instance().p) return false;
    if (s.waterAfter(u, v) > s.instance().H) return false;
    return s.connectedAfter(u, v);
}

std::optional<Move> sampleAdd(Solution& s, Rng& rng) {
    const auto& fr = s.frontier();
    if (fr.size() == 0) return std::nullopt;
    for (int t = 0; t < kTries; ++t) {
        int v = fr[uniformIndex(rng, fr.size())];
        if (addFeasible(s, v)) return Move{Op::Add, -1, v, s.instance().e[v]};
    }
    return std::nullopt;
}

std::optional<Move> sampleRemove(Solution& s, Rng& rng) {
    const auto& mem = s.members();
    if (mem.size() < 2) return std::nullopt;
    for (int t = 0; t < kTries; ++t) {
        int u = mem[uniformIndex(rng, mem.size())];
        if (removeFeasible(s, u)) return Move{Op::Remove, u, -1, -s.instance().e[u]};
    }
    return std::nullopt;
}

std::optional<Move> sampleSwap(Solution& s, Rng& rng) {
    const auto& mem = s.members();
    const auto& fr = s.frontier();
    if (mem.size() < 2 || fr.size() == 0) return std::nullopt;
    const auto& e = s.instance().e;
    for (int t = 0; t < kTries; ++t) {
        int u = mem[uniformIndex(rng, mem.size())];
        int v = fr[uniformIndex(rng, fr.size())];
        if (swapFeasible(s, u, v)) return Move{Op::Swap, u, v, e[v] - e[u]};
    }
    return std::nullopt;
}

// Gera um vizinho: sorteia o operador (Add/Remove/Swap) e, dentro dele, um
// movimento viável. Se não encontrar, devolve "nenhum movimento".
std::optional<Move> generateNeighbor(Solution& s, Rng& rng, const Params& prm) {
    double r = uniformReal(rng);
    if (r < prm.probAdd) return sampleAdd(s, rng);
    if (r < prm.probAdd + prm.probRemove) return sampleRemove(s, rng);
    return sampleSwap(s, rng);
}

void apply(Solution& s, const Move& mv) {
    if (mv.u >= 0) s.remove(mv.u);
    if (mv.v >= 0) s.add(mv.v);
}

// Solução inicial gulosa: começa com C = {p} e, enquanto couber, adiciona o
// setor da fronteira com a maior razão r(v) = e_v / (aumento de W + ε).
// Empates são sorteados.
Solution greedyInitial(const Instance& inst, Rng& rng, double eps) {
    Solution s(inst);
    std::vector<int> ties;
    while (true) {
        double best = -1.0;
        ties.clear();
        int64 w = s.water();
        for (int v : s.frontier().items()) {
            int64 wv = s.waterAfter(-1, v);
            if (wv > inst.H) continue;
            double r = static_cast<double>(inst.e[v]) / (static_cast<double>(wv - w) + eps);
            if (r > best) { best = r; ties.assign(1, v); }
            else if (r == best) ties.push_back(v);
        }
        if (ties.empty()) break;
        s.add(ties[uniformIndex(rng, static_cast<int>(ties.size()))]);
    }
    return s;
}

// Calibração da temperatura: faz uma caminhada aleatória que aceita todo
// movimento viável e mede d, a média de |Δ| das pioras encontradas (ou de
// todas as variações não nulas, se nenhuma piora aparecer).
double calibrateScale(const Solution& start, Rng& rng, const Params& prm) {
    Solution s = start;
    std::vector<int64> deltas;
    const int nMax = prm.nMaxFactor * prm.nCal;
    bool hasWorse = false;
    for (int t = 0; t < nMax && (t < prm.nCal || !hasWorse);) {
        ++t;
        auto mv = generateNeighbor(s, rng, prm);
        if (!mv) continue;
        deltas.push_back(mv->delta);
        hasWorse = hasWorse || mv->delta < 0;
        apply(s, *mv);
    }
    double sum = 0.0;
    int count = 0;
    for (int64 d : deltas)
        if (hasWorse ? d < 0 : d != 0) { sum += std::fabs(static_cast<double>(d)); ++count; }
    return count > 0 ? sum / count : 1.0;
}

}  // namespace

Result simulatedAnnealing(const Instance& inst, const Params& prm) {
    const auto start = Clock::now();
    Result res;
    Rng rng(prm.seed);

    // Se nem o Palácio sozinho cabe na água, não existe solução.
    if (inst.a[inst.p] + inst.f[inst.p] > inst.H) {
        res.feasibleInstance = false;
        res.totalTime = secondsSince(start);
        return res;
    }

    Solution cur = greedyInitial(inst, rng, prm.epsilon);
    res.timeInitial = secondsSince(start);
    res.initialValue = res.bestValue = cur.splendor();
    res.initialSize = cur.size();
    res.bestSectors = cur.members().items();
    res.timeToBest = res.timeInitial;

    // Temperaturas: uma piora de tamanho d é aceita com probabilidade p0 no
    // início (T0) e pMin no fim (Tmin), pois exp(-d/T) = p  <=>  T = -d/ln p.
    res.scale = calibrateScale(cur, rng, prm);
    res.t0 = -res.scale / std::log(prm.p0);
    res.tMin = -res.scale / std::log(prm.pMin);
    const long long L = std::llround(prm.lFactor * inst.n);

    double T = res.t0;
    int k = 0;
    while (T > res.tMin && k < prm.kMax) {
        long long acceptedLevel = 0, movesLevel = 0;
        for (long long it = 0; it < L; ++it) {
            ++res.iterations;
            auto mv = generateNeighbor(cur, rng, prm);
            if (!mv) { ++res.noMove; continue; }
            ++movesLevel;
            // Critério de Metropolis: melhoras sempre; pioras com prob. exp(Δ/T).
            if (mv->delta >= 0 || uniformReal(rng) < std::exp(mv->delta / T)) {
                apply(cur, *mv);
                ++acceptedLevel;
                if (cur.splendor() > res.bestValue) {
                    res.bestValue = cur.splendor();
                    res.bestSectors = cur.members().items();
                    res.iterToBest = res.iterations;
                    res.timeToBest = secondsSince(start);
                }
            }
        }
        res.accepted += acceptedLevel;
        res.trace.push_back({k, T, cur.splendor(), res.bestValue,
                             movesLevel ? static_cast<double>(acceptedLevel) / movesLevel : 0.0});
        T *= prm.alpha;  // resfriamento geométrico
        ++k;
        if (prm.timeLimit > 0 && secondsSince(start) >= prm.timeLimit) {
            res.hitTimeLimit = true;
            break;
        }
    }
    res.levels = k;
    res.totalTime = secondsSince(start);
    return res;
}
