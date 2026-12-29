# 主題 16 結構方程模型
# 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm16_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
# setwd("C:/你的資料夾")
# source("rm16.R", encoding = "UTF-8")
# 拔靴法用隨機抽樣，信賴區間和 Stata 會有些微差異；RMSEA、SRMR、AIC 與 BIC 的算法和 Stata 略有不同，另外列出換算後的值

# 檢查套件
need <- c("readxl", "lavaan")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm16_R.txt", split = TRUE); on.exit(sink())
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

  # 這裡只用原始題項，不需要重新計算平均分數
  d <- as.data.frame(readxl::read_excel("rm_clean.xlsx", sheet = "資料"))
  mea <- "AU =~ au1 + au2 + au3\nLI =~ li1 + li2 + li3\nPI =~ pi1 + pi2 + pi3\nLI ~~ disc\nAU ~ disc + LI\n"
  full <- paste0(mea, "PI ~ AU + LI + disc"); nodirect <- paste0(mea, "PI ~ AU + LI")
  # information = "observed"：標準誤用觀察訊息矩陣計算，和 Stata 的 sem 相同
  est <- function(m) lavaan::sem(m, data = d, meanstructure = TRUE, fixed.x = FALSE, information = "observed")
  # lavaan 把 disc 的平均數與變異數也算成 2 個參數，Stata 沒有，所以另外列出換算後的 AIC 與 BIC
  ic <- function(fit) {
    m <- lavaan::fitMeasures(fit, c("aic", "bic"))
    cat("依 Stata 算法換算：AIC = ", n4(m[[1]] - 4), "  BIC = ", n4(m[[2]] - 2 * log(nrow(d))), "\n", sep = "")
  }

  say("主題 16 結構方程模型")
  f1 <- est(full)
  sol(f1); gof(f1); ic(f1)

  say("各方程式的解釋力")
  r <- ram(f1); y <- c("au1", "au2", "au3", "li1", "li2", "li3", "pi1", "pi2", "pi3", "AU", "PI")
  v <- diag(r$cov)[y]; e <- r$res[y]; r2 <- 1 - e / v
  tab(data.frame(fitted = v, predicted = v - e, residual = e, R2 = r2, mc = sqrt(r2), mc2 = r2, row.names = y))
  cat("整體（CD）=", n4(cd(f1)), "\n")

  # 直接、間接與總效果：找出兩個變數之間的所有路徑，路徑上的係數相乘，再把各條路徑相加
  p <- as.data.frame(lavaan::parameterEstimates(f1)); s <- as.data.frame(lavaan::standardizedSolution(f1))
  key <- function(x) paste0(x$lhs, x$op, x$rhs)
  b <- setNames(p$est, key(p)); bs <- setNames(s$est.std, key(s))
  V <- unclass(lavaan::lavInspect(f1, "vcov"))
  g <- p[p$op %in% c("=~", "~"), ]
  g <- data.frame(from = ifelse(g$op == "=~", g$lhs, g$rhs), to = ifelse(g$op == "=~", g$rhs, g$lhs), key = key(g))
  chain <- function(x, y) {
    o <- list()
    for (i in which(g$from == x)) o <- c(o, if (g$to[i] == y) list(g$key[i]) else lapply(chain(g$to[i], y), function(k) c(g$key[i], k)))
    o
  }
  one <- function(ch) {
    val <- function(b) sum(sapply(ch, function(k) prod(b[k])))
    f <- intersect(unique(unlist(ch)), colnames(V))
    # 標準誤用 delta 法計算
    se <- if (length(f)) {
      dv <- sapply(f, function(j) sum(sapply(ch, function(k) if (j %in% k) prod(b[setdiff(k, j)]) else 0)))
      sqrt(sum(dv * (V[f, f, drop = FALSE] %*% dv)))
    } else NA
    c(b = val(b), se = se, z = val(b) / se, p = 2 * pnorm(-abs(val(b) / se)), std = val(bs))
  }
  for (type in c("直接效果", "間接效果", "總效果")) {
    say(type, "（沒有路徑的不列出）")
    o <- list()
    for (j in y) for (x in c("AU", "PI", "disc", "LI")) {
      ch <- chain(x, j); len <- lengths(ch)
      if (type == "直接效果") ch <- ch[len == 1]
      if (type == "間接效果") ch <- ch[len > 1]
      if (length(ch)) o[[paste(j, "<-", x)]] <- one(ch)
    }
    tab(do.call(rbind, o))
  }

  say("拿掉 disc 到 PI 的直接路徑")
  f2 <- est(nodirect)
  sol(f2); gof(f2); ic(f2)

  say("概似比檢定：有直接路徑與沒有直接路徑的模型")
  m1 <- lavaan::fitMeasures(f1, c("chisq", "df")); m2 <- lavaan::fitMeasures(f2, c("chisq", "df"))
  lr <- m2[[1]] - m1[[1]]; k <- m2[[2]] - m1[[2]]
  cat("chi2(", k, ") = ", n4(lr), "  ", pe(pchisq(lr, k, lower.tail = FALSE)), "\n", sep = "")

  say("標準化間接效果（disc 經過 AU 到 PI）的拔靴法信賴區間（1,000 次，需要幾分鐘）")
  w <- d[c(y[1:9], "disc")]; n <- nrow(w)
  ind <- function(i) {
    f <- tryCatch(suppressWarnings(lavaan::sem(full, data = w[i, ], fixed.x = FALSE, se = "none", test = "none")), error = function(e) NULL)
    if (is.null(f) || !lavaan::lavInspect(f, "converged")) return(NA_real_)
    s <- as.data.frame(lavaan::standardizedSolution(f, se = FALSE)); z <- setNames(s$est.std, key(s))
    z[["AU~disc"]] * z[["PI~AU"]]
  }
  # 先抽好 1,000 組樣本，再逐一估計模型，避免估計模型的過程影響隨機抽樣
  set.seed(2026); idx <- replicate(1000, sample.int(n, n, TRUE))
  obs <- ind(1:n); B <- apply(idx, 2, ind)
  cat("沒有收斂的次數：", sum(is.na(B)), "\n", sep = ""); B <- B[!is.na(B)]
  q <- quantile(B, c(.025, .975), type = 2, names = FALSE); se <- sd(B); z <- obs / se
  cat("\n百分位數法的 95% 信賴區間（報告這一個）\n")
  tab(data.frame(effect = obs, bias = mean(B) - obs, boot_se = se, lower = q[1], upper = q[2], row.names = "ind"))
  cat("\n常態法的 95% 信賴區間（和 Stata 的 bootstrap 表對照用）\n")
  tab(data.frame(effect = obs, boot_se = se, z = z, p = 2 * pnorm(-abs(z)), lower = obs - qnorm(.975) * se, upper = obs + qnorm(.975) * se, row.names = "ind"))
}
run()
