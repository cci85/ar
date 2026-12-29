# 主題 17 多層次模型
# 需要的檔案：rm17.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm17_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
# setwd("C:/你的資料夾")
# source("rm17.R", encoding = "UTF-8")
# lme4 不列出變異數的標準誤，這裡用觀察訊息矩陣另外計算，和 Stata 的 mixed 相同

# 檢查套件
need <- c("readxl", "lme4", "pbkrtest")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm17_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位；沒有數值的格子寫成 -
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", round(x, 4) + 0)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) {
      v <- x[[k]]
      s <- if (k == "p") pv(v) else if (all(v == round(v), na.rm = TRUE)) sprintf("%.0f", v) else n4(v)
      s[is.na(v)] <- "-"; x[[k]] <- s
    }
    print(x)
  }
  z975 <- qnorm(.975)

  # 讀取資料。組平均數中心化：li_w 是粉絲和同一位網紅平均的差距，li_b 是網紅平均和總平均的差距
  d <- as.data.frame(readxl::read_excel("rm17.xlsx", sheet = "資料"))
  li_m <- ave(d$li, d$inf); d$li_w <- d$li - li_m; d$li_b <- li_m - mean(d$li)

  say("描述統計（600 位粉絲，40 位網紅）")
  desc <- function(x) c(n = length(x), mean = mean(x), sd = sd(x), min = min(x), max = max(x))
  tab(t(sapply(d[c("pi", "li", "li_w", "li_b")], desc)))
  cat("\n依自我揭露分組（0 = 無揭露，1 = 有揭露）\n")
  g <- expand.grid(v = c("pi", "li"), disc = 0:1, stringsAsFactors = FALSE)
  tab(cbind(g, t(mapply(function(v, k) desc(d[[v]][d$disc == k])[1:3], g$v, g$disc, USE.NAMES = FALSE))))

  # 估計多層次模型：reml = TRUE 用 REML，FALSE 用 ML
  mix <- function(f, reml = TRUE) lme4::lmer(f, data = d, REML = reml, control = lme4::lmerControl(optCtrl = list(xtol_abs = 1e-10, ftol_abs = 1e-10)))
  ll <- function(m) as.numeric(logLik(m))

  # 隨機效果的變異數、共變數與標準誤（觀察訊息矩陣）
  vc <- function(m) {
    X <- lme4::getME(m, "X"); y <- lme4::getME(m, "y"); G <- as.matrix(lme4::VarCorr(m)$inf)
    J <- outer(d$inf, d$inf, "==") * 1; w <- d$li_w
    if (ncol(G) == 1) {
      D <- list(J); est <- c("var(_cons)" = G[1, 1])
    } else {
      D <- list(J * outer(w, w), J, J * outer(w, w, "+")); est <- c("var(li_w)" = G[2, 2], "var(_cons)" = G[1, 1], "cov(li_w,_cons)" = G[1, 2])
    }
    D <- c(D, list(diag(nrow(X)))); est <- c(est, "var(Residual)" = sigma(m)^2); q <- length(D)
    Vi <- solve(Reduce(`+`, Map(`*`, est, D))); VX <- Vi %*% X
    P <- Vi - VX %*% solve(crossprod(X, VX), t(VX)); PD <- lapply(D, function(k) P %*% k); u <- drop(P %*% y); I <- matrix(0, q, q)
    for (i in 1:q) for (j in 1:q) I[i, j] <- sum((D[[i]] %*% u) * (P %*% (D[[j]] %*% u))) - sum(PD[[i]] * t(PD[[j]])) / 2
    C <- solve(I); dimnames(C) <- list(names(est), names(est))
    list(est = est, V = C)
  }

  # 列出模型：固定效果用 z 檢定；變異數的信賴區間用對數轉換計算，和 Stata 相同
  show <- function(m) {
    n <- table(d$inf); b <- lme4::fixef(m); V <- as.matrix(vcov(m)); se <- sqrt(diag(V)); z <- b / se
    cat("\n", deparse1(formula(m)), "\n", sep = "")
    cat("N = ", sum(n), "  組數 = ", length(n), "  每組人數：最少 ", min(n), "、平均 ", sprintf("%.1f", mean(n)), "、最多 ", max(n), "\n", sep = "")
    cat("限制對數概似值 = ", n4(ll(m)), "\n", sep = "")
    if (length(b) > 1) {
      W <- sum(b[-1] * solve(V[-1, -1, drop = FALSE], b[-1])); k <- length(b) - 1
      cat("Wald chi2(", k, ") = ", sprintf("%.2f", W), "  ", pe(pchisq(W, k, lower.tail = FALSE)), "\n", sep = "")
    }
    cat("\n固定效果\n")
    tab(data.frame(b = b, se = se, z = z, p = 2 * pnorm(-abs(z)), lower = b - z975 * se, upper = b + z975 * se))
    r <- vc(m); e <- r$est; s <- sqrt(diag(r$V)); v <- startsWith(names(e), "var")
    cat("\n隨機效果\n")
    tab(data.frame(est = e, se = s, lower = ifelse(v, e * exp(-z975 * s / e), e - z975 * s), upper = ifelse(v, e * exp(z975 * s / e), e + z975 * s), row.names = names(e)))
    # 和沒有隨機效果的線性模型比較；只有隨機截距時，p 值是卡方分配的一半
    o <- lm(lme4::getME(m, "y") ~ lme4::getME(m, "X") - 1); x <- 2 * (ll(m) - as.numeric(logLik(o, REML = TRUE))); k <- length(e) - 1
    p <- pchisq(x, k, lower.tail = FALSE)
    cat("\n和線性模型的概似比檢定：", if (k == 1) "chibar2(01)" else paste0("chi2(", k, ")"), " = ", sprintf("%.2f", x), "  ", pe(if (k == 1) p / 2 else p), "\n", sep = "")
    invisible(r)
  }

  say("空模型與 ICC")
  r <- show(mix(pi ~ 1 + (1 | inf)))
  a <- r$est[[1]]; s2 <- r$est[[2]]; icc <- a / (a + s2); g <- c(s2, -a) / (a + s2)^2; se <- sqrt(sum(g * (r$V %*% g)))
  h <- z975 * se / (icc * (1 - icc))
  cat("\nICC（信賴區間用 logit 轉換計算，和 Stata 相同）\n")
  tab(data.frame(icc = icc, se = se, lower = plogis(qlogis(icc) - h), upper = plogis(qlogis(icc) + h), row.names = "inf"))

  say("忽略巢狀結構與多層次模型的標準誤")
  m <- lm(pi ~ disc, data = d); s <- summary(m); f <- s$fstatistic
  cat("\n一般迴歸：pi ~ disc\n")
  cat("N = ", nobs(m), "  F(", f[2], ", ", f[3], ") = ", sprintf("%.2f", f[1]), "  ", pe(pf(f[1], f[2], f[3], lower.tail = FALSE)),
      "  R 平方 = ", n4(s$r.squared), "  調整後 R 平方 = ", n4(s$adj.r.squared), "  Root MSE = ", n4(s$sigma), "\n", sep = "")
  r <- cbind(s$coefficients, confint(m)); colnames(r) <- c("b", "se", "t", "p", "lower", "upper"); tab(r)
  cat("\n多層次模型"); show(mix(pi ~ disc + (1 | inf)))

  say("模型一：加入好感度")
  show(mix(pi ~ li_w + li_b + (1 | inf)))

  say("模型二：再加入自我揭露（隨機截距）")
  m2 <- mix(pi ~ li_w + li_b + disc + (1 | inf)); show(m2)

  say("模型三：再加入隨機斜率")
  m3 <- mix(pi ~ li_w + li_b + disc + (1 + li_w | inf)); show(m3)
  x <- 2 * (ll(m3) - ll(m2))
  cat("\n模型三和模型二的概似比檢定：chi2(2) = ", sprintf("%.2f", x), "  ", pe(pchisq(x, 2, lower.tail = FALSE)), "\n", sep = "")

  say("模型四：再加入跨層次交互作用")
  m4 <- mix(pi ~ li_w + disc + li_w:disc + li_b + (1 + li_w | inf)); show(m4)
  b <- lme4::fixef(m4); V <- as.matrix(vcov(m4))
  G <- as.matrix(lme4::VarCorr(m4)$inf)[2:1, 2:1]; dimnames(G) <- list(c("li_w", "_cons"), c("li_w", "_cons"))
  cat("\n隨機效果的共變數矩陣\n"); tab(G)
  # 固定效果的線性組合，和 Stata 的 margins 相同
  lin <- function(L, nm) {
    L <- L[, names(b), drop = FALSE]; e <- drop(L %*% b); se <- sqrt(diag(L %*% V %*% t(L))); z <- e / se
    tab(data.frame(est = e, se = se, z = z, p = 2 * pnorm(-abs(z)), lower = e - z975 * se, upper = e + z975 * se, row.names = nm))
  }
  row <- function(cons, w, disc, wd) cbind("(Intercept)" = cons, li_w = w, disc = disc, li_b = 0, "li_w:disc" = wd)
  cat("\n簡單斜率：有、無揭露時，好感度（組內）的效果\n")
  lin(row(0, 1, 0, 0:1), c("無揭露", "有揭露"))
  cat("\n預測值：li_w = -1、0、1，li_b = 0\n")
  g <- expand.grid(disc = 0:1, w = -1:1)
  lin(row(1, g$w, g$disc, g$w * g$disc), paste0("li_w = ", g$w, " ", c("無揭露", "有揭露")[g$disc + 1]))

  say("模型四：解釋的變異")
  fw <- (b[["li_w"]] + b[["li_w:disc"]] * d$disc) * d$li_w; fb <- b[["disc"]] * d$disc + b[["li_b"]] * d$li_b
  tab(t(sapply(list(fw = fw, fb = fb, li_w = d$li_w), desc)))
  cat("f1 = ", n4(var(fw)), "\nf2 = ", n4(var(fb)), "\n好感度（組內）的變異數 = ", n4(var(d$li_w)), "\n", sep = "")

  say("模型四：Kenward-Roger 修正")
  k <- length(b); E <- diag(k); se <- sqrt(diag(as.matrix(pbkrtest::vcovAdj(m4)))); t <- b / se
  df <- sapply(1:k, function(i) pbkrtest::get_Lb_ddf(m4, E[i, ])); q <- qt(.975, df) * se
  kr <- pbkrtest::KRmodcomp(m4, E[-1, ]); f <- pbkrtest::getKR(kr, "Fstat"); f2 <- pbkrtest::getKR(kr, "ddf")
  cat("F(", k - 1, ", ", sprintf("%.2f", f2), ") = ", sprintf("%.2f", f), "  ", pe(pf(f, k - 1, f2, lower.tail = FALSE)), "\n", sep = "")
  tab(data.frame(b = b, se = se, df = df, t = t, p = 2 * pt(-abs(t), df), lower = b - q, upper = b + q))
  cat("隨機效果的估計值和模型四相同\n")

  say("用 ML 比較模型的 AIC")
  a <- list(a0 = mix(pi ~ 1 + (1 | inf), FALSE), a1 = mix(pi ~ li_w + li_b + (1 | inf), FALSE), a2 = mix(pi ~ li_w + li_b + disc + (1 | inf), FALSE),
            a3 = mix(pi ~ li_w + li_b + disc + (1 + li_w | inf), FALSE), a4 = mix(pi ~ li_w + disc + li_w:disc + li_b + (1 + li_w | inf), FALSE))
  cat("a0 = 空模型，a1 到 a4 = 模型一到模型四\n")
  tab(t(sapply(a, function(m) c(N = nobs(m), ll = ll(m), df = attr(logLik(m), "df"), AIC = AIC(m), BIC = BIC(m)))))
}
run()
