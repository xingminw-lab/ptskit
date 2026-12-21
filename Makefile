PORT ?= 18675
.PHONY: book test preview gallery
book:
	python3 -B book/build.py

test:
	PYTHONPATH=src python3 -B -m unittest discover -s tests
	node --test tests/*.cjs

preview: book
	python3 -m http.server $(PORT) --directory docs --bind 127.0.0.1

gallery:
	python3 -B interactive/build.py
