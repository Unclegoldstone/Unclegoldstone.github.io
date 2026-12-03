---
id: cpp-pointer-const
title: 指针与 const：四种声明的区别
topic: cpp
description: 用一张对比表和一个小例子，区分四种指针声明。
tags: [C++, 指针, const]
date: 2026-11-27
draft: false
---

只看两件事：能否改所指的值，能否改指向。

| 类型 | 声明 | 通过 `*p` 改值 | 给 `p` 改指向 |
| --- | --- | --- | --- |
| 普通指针 | `int* p` | 可以 | 可以 |
| 常量指针 | `const int* p` | 不可以 | 可以 |
| 指针常量 | `int* const p` | 可以 | 不可以 |
| 常量指针常量 | `const int* const p` | 不可以 | 不可以 |

const 在 `*` 左侧限制改值，在右侧限制改指向。限制通过指针写入，不会把原本的普通变量变成常量。
