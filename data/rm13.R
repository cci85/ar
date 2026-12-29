# 主題 13 探索性與驗證性因素分析
# 需要的檔案：rm_efa.xlsx、rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm13_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
# setwd("C:/你的資料夾")
# source("rm13.R", encoding = "UTF-8")
# 平行分析與拔靴法用隨機數，結果和 Stata 會有些微差異；RMSEA 與 SRMR 的算法和 Stata 略有不同，另外列出換算後的值

# 檢查套件
need <- c("readxl", "psych", "GPArotation", "lavaan")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm13_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位；固定不估計的參數沒有標準誤，寫成 -
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", x)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) {
      v <- x[[k]]
      s <- if (k == "p") pv(v) else if (all(v == round(v), na.rm = TRUE)) sprintf("%.0f", v) else n4(v)
      s[is.na(v)] <- "-"; x[[k]] <- s
    }
    print(x)
  }

  # 由估計值算出模型的共變數矩陣（cov）、殘差變異數（res）與內生變數的名稱（y）
  ram <- function(fit) {
    p <- as.data.frame(lavaan::parameterEstimates(fit)); p <- p[p$op %in% c("=~", "~", "~~"), ]
    v <- unique(c(p$lhs, p$rhs)); B <- S <- matrix(0, length(v), length(v), dimnames = list(v, v))
    for (i in seq_len(nrow(p))) {
      a <- p$lhs[i]; b <- p$rhs[i]; e <- p$est[i]
      if (p$op[i] == "=~") B[b, a] <- e else if (p$op[i] == "~") B[a, b] <- e else S[a, b] <- S[b, a] <- e
    }
    W <- solve(diag(length(v)) - B); C <- W %*% S %*% t(W); dimnames(C) <- list(v, v)
    list(cov = C, res = diag(S), y = v[rowSums(B != 0) > 0])
  }
  # 決定係數 CD，和 Stata 的 estat gof 相同
  cd <- function(fit) { r <- ram(fit); 1 - prod(r$res[r$y]) / det(r$cov[r$y, r$y]) }
  # 標準化的估計值：變異數的信賴區間用對數轉換計算，和 Stata 相同
  sol <- function(fit) {
    s <- as.data.frame(lavaan::standardizedSolution(fit)); lv <- unique(s$lhs[s$op == "=~"])
    s <- s[!(s$op == "~1" & s$lhs %in% c(lv, "disc")) & !(s$lhs == "disc" & s$rhs == "disc"), ]
    s <- s[order(match(s$op, c("~", "=~", "~1", "~~"))), ]
    y <- c(s$rhs[s$op == "=~"], s$lhs[s$op == "~"]); v <- s$op == "~~" & s$lhs == s$rhs
    nm <- ifelse(v, paste0("var(", ifelse(s$lhs %in% y, "e.", ""), s$lhs, ")"),
          ifelse(s$op == "~~", paste0("cov(", s$lhs, ",", s$rhs, ")"),
          ifelse(s$op == "~1", paste(s$lhs, "<- _cons"),
          ifelse(s$op == "=~", paste(s$rhs, "<-", s$lhs), paste(s$lhs, "<-", s$rhs)))))
    b <- s$est.std; se <- ifelse(s$se < 1e-6, NA, s$se); z <- ifelse(v, NA, b / se); q <- qnorm(.975) * se; k <- exp(q / b)
    cat("標準化的估計值與 95% 信賴區間\n")
    tab(data.frame(est = b, se = se, z = z, p = 2 * pnorm(-abs(z)), lower = ifelse(v, b / k, b - q), upper = ifelse(v, b * k, b + q), row.names = nm))
  }
  # 適配度
  gof <- function(fit) {
    m <- lavaan::fitMeasures(fit); g <- function(k) as.numeric(m[k])
    cat("\n適配度\n")
    cat("對數概似值 = ", n4(g("logl")), "\n", sep = "")
    cat("卡方值（模型）：chi2(", g("df"), ") = ", n4(g("chisq")), "  ", pe(g("pvalue")), "\n", sep = "")
    cat("卡方值（基準模型）：chi2(", g("baseline.df"), ") = ", n4(g("baseline.chisq")), "  ", pe(g("baseline.pvalue")), "\n", sep = "")
    cat("RMSEA = ", n4(g("rmsea")), "  90% CI [", n4(g("rmsea.ci.lower")), ", ", n4(g("rmsea.ci.upper")), "]  pclose = ", pv(g("rmsea.pvalue")), "\n", sep = "")
    cat("AIC = ", n4(g("aic")), "  BIC = ", n4(g("bic")), "\n", sep = "")
    cat("CFI = ", n4(g("cfi")), "  TLI = ", n4(g("tli")), "\n", sep = "")
    cat("SRMR = ", n4(g("srmr")), "  CD = ", n4(cd(fit)), "\n", sep = "")
    # Stata 的 RMSEA 用 N - 1 計算，SRMR 不包含平均數，所以另外列出換算後的值
    N <- g("ntotal"); a <- sqrt(N / (N - 1))
    pc <- pchisq(g("chisq"), g("df"), ncp = .05^2 * g("df") * (N - 1), lower.tail = FALSE)
    cat("依 Stata 算法換算（兩種算法只報告一種）：RMSEA = ", n4(a * g("rmsea")), "  90% CI [", n4(a * g("rmsea.ci.lower")), ", ", n4(a * g("rmsea.ci.upper")),
        "]  pclose = ", pv(pc), "  SRMR = ", n4(g("srmr_bentler_nomean")), "\n", sep = "")
  }

  say("主題 13 探索性因素分析（300 人）")
  w <- as.data.frame(readxl::read_excel("rm_efa.xlsx", sheet = "資料"))
  it <- c("au1", "au2", "au3", "li1", "li2", "li3", "pi1", "pi2", "pi3", "pi4")
  n <- nrow(w); R <- cor(w[it]); k <- ncol(R)
  chi <- -(n - 1 - (2 * k + 5) / 6) * log(det(R)); df <- k * (k - 1) / 2
  cat("Bartlett 球形檢定：chi2(", df, ") = ", sprintf("%.2f", chi), "  ", pe(pchisq(chi, df, lower.tail = FALSE)), "\n", sep = "")

  # 平行分析：1,000 組隨機資料的平均特徵值
  set.seed(2026)
  rnd <- rowMeans(replicate(1000, eigen(cor(matrix(rnorm(n * k), n)), symmetric = TRUE, only.values = TRUE)$values))
  cat("\n平行分析：真實資料的特徵值，與 1,000 組隨機資料的平均特徵值\n")
  tab(data.frame(real = eigen(R, symmetric = TRUE)$values, random = rnd, row.names = paste0("e", 1:k)))

  # 探索性因素分析：迭代主因素法抽取三個因素，再用斜交轉軸（oblimin）
  efa <- function(it) {
    R <- cor(w[it]); k <- ncol(R); fn <- paste0("Factor", 1:3)
    f <- psych::fa(R, nfactors = 3, n.obs = n, fm = "pa", rotate = "none", SMC = TRUE, min.err = 1e-9, max.iter = 2000)
    L <- matrix(as.numeric(f$loadings), k, 3, dimnames = list(it, fn)); h <- rowSums(L^2)
    Rh <- R; diag(Rh) <- h; ev <- eigen(Rh, symmetric = TRUE)$values
    cat("\n特徵值（轉軸前）\n")
    tab(data.frame(eigenvalue = ev, difference = c(-diff(ev), NA), proportion = ev / sum(ev), cumulative = cumsum(ev) / sum(ev), row.names = paste0("Factor", 1:k)))
    chi <- -(n - (2 * k + 5) / 6) * log(det(R)); df <- k * (k - 1) / 2
    cat("獨立模型與飽和模型的概似比檢定：chi2(", df, ") = ", sprintf("%.2f", chi), "  ", pe(pchisq(chi, df, lower.tail = FALSE)), "\n", sep = "")
    cat("\n因素負荷量（轉軸前）與獨特性\n"); tab(cbind(L, uniqueness = 1 - h))
    m <- psych::KMO(R)
    cat("\nKMO 取樣適切性\n"); tab(data.frame(kmo = c(as.numeric(m$MSAi), as.numeric(m$MSA)), row.names = c(it, "整體")))

    o <- GPArotation::oblimin(L, eps = 1e-8, maxit = 10000)
    # 因素依變異數由大到小排列，並讓負荷量的總和為正，和 Stata 相同
    v <- colSums((o$loadings %*% o$Phi)^2); i <- order(v, decreasing = TRUE); g <- sign(colSums(o$loadings))
    P <- sweep(o$loadings, 2, g, "*")[, i]; Th <- sweep(o$Th, 2, g, "*")[, i]; Phi <- (o$Phi * outer(g, g))[i, i]
    dimnames(P) <- list(it, fn); dimnames(Th) <- dimnames(Phi) <- list(fn, fn)
    cat("\n斜交轉軸後各因素的變異數\n"); tab(data.frame(variance = v[i], proportion = v[i] / sum(h), row.names = fn))
    cat("\n因素負荷量（斜交轉軸後）與獨特性\n"); tab(cbind(P, uniqueness = 1 - h))
    cat("\n轉軸矩陣\n"); tab(Th)
    cat("\n因素之間的相關\n"); tab(Phi)
  }
  say("10 題"); efa(it)
  say("刪除第 10 題之後的 9 題"); efa(it[1:9])

  say("主題 13 驗證性因素分析（128 人）")
  # 這裡只用原始題項，不需要重新計算平均分數
  d <- as.data.frame(readxl::read_excel("rm_clean.xlsx", sheet = "資料")); it <- it[1:9]
  # information = "observed"：標準誤用觀察訊息矩陣計算，和 Stata 的 sem 相同
  cfa <- function(m) lavaan::cfa(m, data = d, meanstructure = TRUE, information = "observed")
  fit <- cfa("AU =~ au1 + au2 + au3\nLI =~ li1 + li2 + li3\nPI =~ pi1 + pi2 + pi3")
  sol(fit); gof(fit)
  cat("\n組合信度 CR 與平均變異萃取量 AVE\n")
  s <- as.data.frame(lavaan::standardizedSolution(fit)); s <- s[s$op == "=~", ]
  tab(t(sapply(split(s$est.std, s$lhs), function(l) c(CR = sum(l)^2 / (sum(l)^2 + sum(1 - l^2)), AVE = mean(l^2)))))

  say("單因素模型")
  fit <- cfa(paste("G =~", paste(it, collapse = " + ")))
  sol(fit); gof(fit)

  say("HTMT 與拔靴法信賴區間（5,000 次）")
  cat("h1 = 真實性與好感度，h2 = 真實性與購買意願，h3 = 好感度與購買意願\n")
  X <- as.matrix(d[it]); n <- nrow(X)
  htmt <- function(i) {
    C <- cor(X[i, ]); a <- 1:3; l <- 4:6; p <- 7:9
    u <- function(g) mean(C[g, g][lower.tri(diag(3))])
    h <- function(g1, g2) mean(C[g1, g2]) / sqrt(u(g1) * u(g2))
    c(h1 = h(a, l), h2 = h(a, p), h3 = h(l, p))
  }
  set.seed(2026)
  obs <- htmt(1:n); B <- t(replicate(5000, htmt(sample.int(n, n, TRUE))))
  q <- apply(B, 2, quantile, c(.025, .975), type = 2); se <- apply(B, 2, sd); z <- obs / se
  cat("\n百分位數法的 95% 信賴區間（報告這一個）\n")
  tab(cbind(htmt = obs, bias = colMeans(B) - obs, boot_se = se, lower = q[1, ], upper = q[2, ]))
  cat("\n常態法的 95% 信賴區間（和 Stata 的 bootstrap 表對照用）\n")
  tab(cbind(htmt = obs, boot_se = se, z = z, p = 2 * pnorm(-abs(z)), lower = obs - qnorm(.975) * se, upper = obs + qnorm(.975) * se))
}
run()
