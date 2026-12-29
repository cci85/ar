# 主題 15 調節效果
# 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm15_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm15.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl", "emmeans")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm15_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", x)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) x[[k]] <- if (k == "p") pv(x[[k]]) else if (all(x[[k]] == round(x[[k]]))) sprintf("%.0f", x[[k]]) else n4(x[[k]])
    print(x)
  }

  # 讀取資料，並重新計算平均分數，避免 Excel 小數位數的影響
  d <- as.data.frame(readxl::read_excel("rm_clean.xlsx", sheet = "資料"))
  d$li <- rowMeans(d[c("li1", "li2", "li3")], na.rm = TRUE)
  d$au <- rowMeans(d[c("au1", "au2", "au3")], na.rm = TRUE)
  d$pi <- rowMeans(d[c("pi1", "pi2", "pi3")], na.rm = TRUE)
  d$fdisc <- factor(d$disc, levels = 0:1, labels = c("無揭露", "有揭露"))
  d$fprod <- factor(d$prod, levels = 0:1, labels = c("美妝", "3C"))

  # 列出迴歸結果：係數、標準誤、t、p 與 95% 信賴區間
  ci <- function(m) {
    s <- summary(m); f <- s$fstatistic
    cat("\n", deparse1(formula(m)), "\n", sep = "")
    cat("N = ", length(residuals(m)), "  F(", f[2], ", ", f[3], ") = ", sprintf("%.2f", f[1]), "  ", pe(pf(f[1], f[2], f[3], lower.tail = FALSE)),
        "  R 平方 = ", n4(s$r.squared), "  調整後 R 平方 = ", n4(s$adj.r.squared), "\n", sep = "")
    r <- cbind(s$coefficients, confint(m)); colnames(r) <- c("b", "se", "t", "p", "lower", "upper"); tab(r)
  }

  # 變異數膨脹因素
  vif <- function(x) { v <- diag(solve(cor(x))); tab(cbind(VIF = v, "1/VIF" = 1 / v)); cat("平均 VIF =", sprintf("%.2f", mean(v)), "\n") }

  # 階層迴歸：每一步的 F 檢定與 R 平方增加量
  nest <- function(...) {
    ms <- list(...); prev <- update(ms[[1]], . ~ 1); r0 <- 0
    for (i in seq_along(ms)) {
      a <- anova(prev, ms[[i]]); r <- summary(ms[[i]])$r.squared
      cat("第", i, "步：F(", a$Df[2], ", ", a$Res.Df[2], ") = ", sprintf("%.2f", a$F[2]), "  ", pe(a[["Pr(>F)"]][2]), "  R 平方 = ", n4(r), "  增加量 = ", n4(r - r0), "\n", sep = "")
      prev <- ms[[i]]; r0 <- r
    }
  }

  say("調節變數是類別：每一種產品裡，自我揭露的效果")
  m <- lm(pi ~ fdisc * fprod, data = d)
  g <- emmeans::emmeans(m, ~ fdisc | fprod)
  s <- as.data.frame(summary(emmeans::contrast(g, "revpairwise"), infer = TRUE))
  cat("有揭露 - 無揭露\n")
  tab(data.frame(effect = s$estimate, se = s$SE, F = s$t.ratio^2, t = s$t.ratio, p = s$p.value, lower = s$lower.CL, upper = s$upper.CL, row.names = as.character(s$fprod)))
  a <- anova(lm(pi ~ fprod, data = d), m)
  cat("兩個效果一起檢定：F(", a$Df[2], ", ", a$Res.Df[2], ") = ", sprintf("%.2f", a$F[2]), "  ", pe(a[["Pr(>F)"]][2]), "\n", sep = "")
  s <- as.data.frame(emmeans::emmeans(m, ~ fdisc * fprod))
  cat("\n四組的平均數\n"); tab(data.frame(mean = s$emmean, se = s$SE, lower = s$lower.CL, upper = s$upper.CL, row.names = paste(s$fdisc, s$fprod)))

  say("調節變數是連續：中心化")
  d$lic <- d$li - mean(d$li); d$disc_lic <- d$disc * d$lic; d$disc_li <- d$disc * d$li
  m1 <- lm(pi ~ disc + lic + disc_lic, data = d); ci(m1)
  cat("\n"); vif(d[c("disc", "lic", "disc_lic")])
  cat("\n"); nest(lm(pi ~ disc + lic, data = d), m1)
  say("調節變數是連續：未中心化")
  m2 <- lm(pi ~ disc + li + disc_li, data = d); ci(m2)
  cat("\n"); vif(d[c("disc", "li", "disc_li")])

  say("簡單斜率：平均數減、加一個標準差（3.30、4.50、5.70）")
  b <- coef(m2); V <- vcov(m2); tc <- qt(.975, df.residual(m2)); w <- c(3.3, 4.5, 5.7)
  e <- b[["disc"]] + b[["disc_li"]] * w
  se <- sqrt(V["disc", "disc"] + 2 * w * V["disc", "disc_li"] + w^2 * V["disc_li", "disc_li"])
  tab(data.frame(li = w, effect = e, se = se, t = e / se, p = 2 * pt(-abs(e / se), df.residual(m2)), lower = e - tc * se, upper = e + tc * se))
  cat("\n各點的預測值\n")
  nd <- expand.grid(disc = 0:1, li = w); nd$disc_li <- nd$disc * nd$li
  r <- predict(m2, nd, se.fit = TRUE, interval = "confidence")
  tab(data.frame(nd[c("li", "disc")], fit = r$fit[, "fit"], se = r$se.fit, lower = r$fit[, "lwr"], upper = r$fit[, "upr"]))

  say("Johnson-Neyman 法的界線")
  qa <- b[["disc_li"]]^2 - tc^2 * V["disc_li", "disc_li"]
  qb <- 2 * (b[["disc"]] * b[["disc_li"]] - tc^2 * V["disc", "disc_li"])
  qc <- b[["disc"]]^2 - tc^2 * V["disc", "disc"]; dt <- qb^2 - 4 * qa * qc
  if (dt < 0) cat("沒有界線\n") else cat("J-N 界線 =", sprintf("%.2f", (-qb - sqrt(dt)) / (2 * qa)), "和", sprintf("%.2f", (-qb + sqrt(dt)) / (2 * qa)), "\n")
}
run()
