# 主題 7 實驗設計：髒話評論研究的四個實驗（模擬資料）
# 需要的檔案：rm07.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm07_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm07.R", encoding = "UTF-8")
# 拔靴法用隨機抽樣，信賴區間和 Stata 會有些微差異

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm07_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", x)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) x[[k]] <- if (k == "p") pv(x[[k]]) else if (k == "n") sprintf("%.0f", x[[k]]) else n4(x[[k]])
    print(x)
  }

  # 讀取一個實驗。cond 的第一個水準是髒話組，其他組都和它比較
  dat <- function(sheet, codes, labels) {
    d <- as.data.frame(readxl::read_excel("rm07.xlsx", sheet = sheet))
    d$g <- factor(d$cond, levels = codes, labels = labels); d
  }

  # 由非中心 F 分配計算淨 eta 平方的 95% 信賴區間
  eta <- function(f, a, b) {
    g <- function(p) if (pf(f, a, b) <= p) 0 else uniroot(function(l) pf(f, a, b, ncp = l) - p, c(0, 10 * f * a + 100))$root
    l <- c(g(.975), g(.025)); c(f * a / (f * a + b), l / (l + a + b + 1))
  }

  # 單因子變異數分析：各組描述統計、F 檢定、淨 eta 平方，以及髒話組和其他組的對比
  aov1 <- function(d, v, name) {
    d <- d[!is.na(d[[v]]), ]; d$y <- d[[v]]; d$g <- droplevels(d$g)
    cat("\n--- ", name, "（", v, "）---\n", sep = "")
    s <- split(d$y, d$g); tab(data.frame(n = sapply(s, length), mean = sapply(s, mean), sd = sapply(s, sd)))
    m <- lm(y ~ g, data = d); a <- anova(m); f <- a$F[1]; e <- eta(f, a$Df[1], a$Df[2])
    cat("F(", a$Df[1], ", ", a$Df[2], ") = ", sprintf("%.2f", f), "  ", pe(a[["Pr(>F)"]][1]),
        "  淨 eta 平方 = ", n4(e[1]), "  95% CI [", n4(e[2]), ", ", n4(e[3]), "]\n", sep = "")
    k <- summary(m)$coefficients[-1, , drop = FALSE]; ci <- confint(m)[-1, , drop = FALSE]; L <- levels(d$g)
    tab(data.frame(diff = -k[, 1], se = k[, 2], t = -k[, 3], p = k[, 4], lower = -ci[, 2], upper = -ci[, 1], row.names = paste(L[1], "-", L[-1])))
  }

  # 平行中介：X = 組別，M = 感受強度與屬性強度，Y = 產品態度
  med <- function(d) {
    L <- levels(d$g); k <- length(L) - 1
    m <- lm(att ~ g + feel + attr, data = d); s <- summary(m)$coefficients; ci <- confint(m); j <- 1 + seq_len(k)
    cat("\n中介變數對產品態度的效果（控制組別）\n")
    b <- c("feel", "attr"); tab(data.frame(b = s[b, 1], se = s[b, 2], t = s[b, 3], p = s[b, 4], lower = ci[b, 1], upper = ci[b, 2], row.names = c("感受強度", "屬性強度")))
    cat("\n直接效果（控制兩個中介變數）\n")
    tab(data.frame(b = -s[j, 1], se = s[j, 2], t = -s[j, 3], p = s[j, 4], lower = -ci[j, 2], upper = -ci[j, 1], row.names = paste(L[1], "-", L[-1])))
    X <- model.matrix(~ g, d); M <- as.matrix(d[c("feel", "attr")]); y <- d$att; n <- nrow(d)
    f <- function(i) {
      x <- X[i, , drop = FALSE]
      a <- .lm.fit(x, M[i, ])$coefficients[j, , drop = FALSE]
      q <- .lm.fit(cbind(x, M[i, ]), y[i])$coefficients[k + 2:3]
      e <- cbind(-a[, 1] * q[1], -a[, 2] * q[2]); as.vector(t(cbind(e, e[, 1] - e[, 2])))
    }
    set.seed(2026); o <- f(1:n); B <- replicate(5000, f(sample.int(n, n, TRUE)))
    q <- apply(B, 1, quantile, c(.025, .975), type = 2)
    cat("\n間接效果：拔靴法 5,000 次，百分位數法的 95% 信賴區間\n")
    tab(data.frame(effect = o, boot_se = apply(B, 1, sd), lower = q[1, ], upper = q[2, ],
      row.names = paste0(rep(paste(L[1], "-", L[-1]), each = 3), "：", c("經由感受強度", "經由屬性強度", "兩者的差異"))))
  }

  # 每個實驗共同的主要分析
  main <- function(d) {
    cat("\n【操弄檢核】\n"); aov1(d, "off", "知覺冒犯")
    cat("\n【主要分析】\n"); aov1(d, "att", "產品態度")
    cat("\n【中介變數】\n"); aov1(d, "feel", "感受強度"); aov1(d, "attr", "屬性強度")
    cat("\n【平行中介】\n"); med(d)
  }

  say("實驗 1a：有髒話、無髒話")
  d <- dat("實驗1a", c(1, 0), c("有髒話", "無髒話")); main(d)
  cat("\n【產品態度的獨立樣本 t 檢定，和變異數分析的結果相同】\n")
  r <- t.test(att ~ g, data = d, var.equal = TRUE); n <- table(d$g); k <- sqrt(1 / n[[1]] + 1 / n[[2]]); tv <- unname(r$statistic); v <- unname(r$parameter)
  nc <- function(p) uniroot(function(l) pt(tv, v, ncp = l) - p, c(tv - 10, tv + 10))$root
  cat("t(", v, ") = ", n4(tv), "  ", pe(r$p.value), "  平均數差 = ", n4(-diff(r$estimate)), "  95% CI [", n4(r$conf.int[1]), ", ", n4(r$conf.int[2]), "]\n", sep = "")
  cat("Cohen's d = ", n4(tv * k), "  95% CI [", n4(nc(.975) * k), ", ", n4(nc(.025) * k), "]\n", sep = "")

  say("實驗 1b：damn、super、insanely")
  d <- dat("實驗1b", 1:3, c("damn", "super", "insanely")); main(d)
  cat("\n【替代解釋】\n"); aov1(d, "arousal", "喚起程度"); aov1(d, "time", "閱讀秒數")

  say("實驗 2：零個、兩個、五個髒話")
  d <- dat("實驗2", c(2, 0, 5), c("兩個", "零個", "五個")); main(d)
  cat("\n【混淆檢核】\n"); aov1(d, "handy", "好用"); aov1(d, "portable", "可攜"); aov1(d, "charge", "蓄電力")
  cat("\n【歸因：分數愈高，愈認為髒話來自產品；只有兩個和五個髒話組填答】\n"); aov1(d, "cause", "歸因")

  say("實驗 3：未遮蔽 damn、遮蔽 d@mn、委婉 darn")
  d <- dat("實驗3", 1:3, c("未遮蔽", "遮蔽", "委婉")); main(d)
  cat("\n【替代解釋】\n"); aov1(d, "arousal", "喚起程度"); aov1(d, "believe", "評論者可信度"); aov1(d, "close", "人際親近感")
}
run()
